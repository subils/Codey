import "server-only";

import {
  HINT_STREAK_THRESHOLD,
  deriveStudentState,
  type AheadStudent,
  type ClassHint,
  type ClassStudent,
  type HeatmapData,
  type HeatmapProblem,
  type MisconceptionInClass,
  type ProblemType,
  type SessionStatus,
  type StudentRef,
  type StudentProblemProgress,
  type StuckStudent,
  type TopicId,
} from "@/lib/contracts";
import { getSupabase } from "@/lib/supabase/server";

/*
 * Builds HeatmapData (lib/contracts.ts) for one session: the live picture of
 * the class. Queries only, no AI, all in parallel: it backs the teacher
 * dashboard (polled every 3 s) and the input of the AI recommendation.
 *
 * Shared on purpose: GET /api/sessions/[id]/heatmap (David's route) can call
 * buildHeatmapData() so both always describe the class the same way.
 */

type SessionRow = {
  id: string;
  status: SessionStatus;
  created_at: string;
  class_id: string;
  classes: { id: string; name: string; join_code: string } | null;
  topics: { id: TopicId; name: string; position: number } | null;
};
type SessionProblemRow = {
  position: number;
  problems: { id: string; type: ProblemType; title: string; topic_id: TopicId; solution_lines: string[] | null; code_lines: string[] | null } | null;
};
type LineRow = { problem_id: string; student_id: string; line_index: number; status: "correct" | "wrong" | "missing" | "partial" };
type StudentRow = { id: string; name: string; is_simulated: boolean };
type ProgressRow = { student_id: string; problem_id: string; wrong_streak: number; hints_shown: number; solved: boolean };
type DiagnosisRow = { student_id: string; misconception_code: string; confidence: number };
type CatalogRow = { code: string; concept: string; description: string };
type MemoryRow = { student_id: string; misconception_code: string; evidence_count: number; resolved: boolean };

/** A student counts as stuck from 2 wrong blocks in a row or 2 hints on a problem. */
const STUCK_STREAK = HINT_STREAK_THRESHOLD - 1;
const STUCK_HINTS = 2;

/** Returns null when the session does not exist. */
export async function buildHeatmapData(sessionId: string): Promise<HeatmapData | null> {
  const db = getSupabase();

  const { data: session, error: sessionError } = await db
    .from("sessions")
    .select("id, status, created_at, class_id, classes(id, name, join_code), topics(id, name, position)")
    .eq("id", sessionId)
    .maybeSingle<SessionRow>();
  if (sessionError) throw sessionError;
  if (!session || !session.classes || !session.topics) return null;

  const [problemsRes, linesRes, studentsRes, progressRes, diagnosesRes, catalogRes] = await Promise.all([
    db
      .from("session_problems")
      .select("position, problems(id, type, title, topic_id, solution_lines, code_lines)")
      .eq("session_id", sessionId)
      .order("position")
      .returns<SessionProblemRow[]>(),
    db.from("line_results").select("problem_id, student_id, line_index, status").eq("session_id", sessionId).returns<LineRow[]>(),
    db.from("students").select("id, name, is_simulated").eq("class_id", session.class_id).returns<StudentRow[]>(),
    db
      .from("student_progress")
      .select("student_id, problem_id, wrong_streak, hints_shown, solved")
      .eq("session_id", sessionId)
      .returns<ProgressRow[]>(),
    db
      .from("diagnoses")
      .select("student_id, misconception_code, confidence, evaluations!inner(session_id)")
      .eq("evaluations.session_id", sessionId)
      .returns<DiagnosisRow[]>(),
    db.from("misconceptions").select("code, concept, description").returns<CatalogRow[]>(),
  ]);
  for (const res of [problemsRes, linesRes, studentsRes, progressRes, diagnosesRes, catalogRes]) {
    if (res.error) throw res.error;
  }
  const sessionProblems = problemsRes.data ?? [];
  const lineRows = linesRes.data ?? [];
  const students = studentsRes.data ?? [];
  const progress = progressRes.data ?? [];
  const diagnoses = diagnosesRes.data ?? [];
  const catalog = new Map((catalogRes.data ?? []).map((c) => [c.code, c]));

  const studentById = new Map(students.map((s) => [s.id, s]));
  const ref = (id: string): StudentRef | null => {
    const s = studentById.get(id);
    return s ? { id: s.id, name: s.name, isSimulated: s.is_simulated } : null;
  };

  // Memory of the students diagnosed in this session (for "seen before").
  const diagnosedIds = [...new Set(diagnoses.map((d) => d.student_id))];
  let memory: MemoryRow[] = [];
  if (diagnosedIds.length > 0) {
    const { data, error } = await db
      .from("student_misconceptions")
      .select("student_id, misconception_code, evidence_count, resolved")
      .in("student_id", diagnosedIds)
      .returns<MemoryRow[]>();
    if (error) throw error;
    memory = data;
  }
  const memoryByKey = new Map(memory.map((m) => [`${m.student_id}|${m.misconception_code}`, m]));

  // --- Problems and lines -------------------------------------------------------------
  const problems: HeatmapProblem[] = sessionProblems.flatMap(({ position, problems: p }) => {
    if (!p) return [];
    const texts = (p.type === "blocks" ? p.solution_lines : p.code_lines) ?? [];
    const rows = lineRows.filter((r) => r.problem_id === p.id);
    const lines = texts.map((text, index) => {
      const onLine = rows.filter((r) => r.line_index === index);
      const count = (status: LineRow["status"]) => onLine.filter((r) => r.status === status).length;
      return {
        index,
        text,
        correct: count("correct"),
        wrong: count("wrong"),
        missing: count("missing"),
        partial: count("partial"),
        struggling: onLine
          .filter((r) => r.status === "wrong" || r.status === "partial")
          .flatMap((r) => ref(r.student_id) ?? []),
      };
    });
    const progressOnProblem = progress.filter((r) => r.problem_id === p.id);
    const attempted = new Set([...rows.map((r) => r.student_id), ...progressOnProblem.map((r) => r.student_id)]);
    return [
      {
        id: p.id,
        type: p.type,
        title: p.title,
        position,
        topicId: p.topic_id,
        lines,
        attempted: attempted.size,
        solved: progressOnProblem.filter((r) => r.solved).length,
      },
    ];
  });

  // --- Misconceptions diagnosed in this session (still unresolved) ----------------------
  const byCode = new Map<string, Map<string, { confidence: number; inSession: number }>>();
  for (const d of diagnoses) {
    const students = byCode.get(d.misconception_code) ?? new Map();
    const prev = students.get(d.student_id);
    students.set(d.student_id, {
      confidence: Math.max(prev?.confidence ?? 0, d.confidence),
      inSession: (prev?.inSession ?? 0) + 1,
    });
    byCode.set(d.misconception_code, students);
  }
  const misconceptions: MisconceptionInClass[] = [...byCode.entries()]
    .flatMap(([code, perStudent]) => {
      const entry = catalog.get(code);
      if (!entry) return [];
      const list = [...perStudent.entries()].flatMap(([studentId, info]) => {
        const mem = memoryByKey.get(`${studentId}|${code}`);
        if (mem?.resolved) return []; // fixed since: no longer part of the picture
        const student = ref(studentId);
        if (!student) return [];
        return [{ ...student, confidence: info.confidence, seenBefore: (mem?.evidence_count ?? 0) > info.inSession }];
      });
      return list.length ? [{ code, concept: entry.concept, description: entry.description, students: list }] : [];
    })
    .sort((a, b) => b.students.length - a.students.length);

  // --- Stuck and ahead ---------------------------------------------------------------------
  const stuckByStudent = new Map<string, StuckStudent>();
  for (const row of progress) {
    if (row.solved || (row.wrong_streak < STUCK_STREAK && row.hints_shown < STUCK_HINTS)) continue;
    const student = ref(row.student_id);
    if (!student) continue;
    const current = stuckByStudent.get(row.student_id);
    const score = row.wrong_streak + row.hints_shown;
    if (!current || score > current.wrongStreak + current.hintsShown) {
      stuckByStudent.set(row.student_id, { ...student, problemId: row.problem_id, wrongStreak: row.wrong_streak, hintsShown: row.hints_shown });
    }
  }
  const stuck = [...stuckByStudent.values()].sort((a, b) => b.wrongStreak + b.hintsShown - (a.wrongStreak + a.hintsShown));

  const solvedByStudent = new Map<string, number>();
  for (const row of progress) if (row.solved) solvedByStudent.set(row.student_id, (solvedByStudent.get(row.student_id) ?? 0) + 1);
  const aheadThreshold = Math.max(2, Math.ceil(problems.length * 0.6));
  const ahead: AheadStudent[] = [...solvedByStudent.entries()]
    .filter(([, count]) => count >= aheadThreshold)
    .flatMap(([id, solvedCount]) => {
      const student = ref(id);
      return student ? [{ ...student, solvedCount }] : [];
    })
    .sort((a, b) => b.solvedCount - a.solvedCount);

  // --- Every student of the class, with their state (same rule as the screens) -----------
  const classStudents: ClassStudent[] = students
    .map((s) => {
      const perProblem: StudentProblemProgress[] = problems.map((problem) => {
        const row = progress.find((r) => r.student_id === s.id && r.problem_id === problem.id);
        const statuses = lineRows.filter((r) => r.student_id === s.id && r.problem_id === problem.id);
        const lines = problem.lines.map((line) => statuses.find((r) => r.line_index === line.index)?.status ?? null);
        return {
          problemId: problem.id,
          attempted: Boolean(row) || statuses.length > 0,
          solved: row?.solved ?? false,
          wrongStreak: row?.wrong_streak ?? 0,
          hintsShown: row?.hints_shown ?? 0,
          lines,
        };
      });
      return { id: s.id, name: s.name, isSimulated: s.is_simulated, state: deriveStudentState(perProblem), problems: perProblem };
    })
    .sort((a, b) => a.name.localeCompare(b.name));

  const activeStudents = new Set([...lineRows.map((r) => r.student_id), ...progress.map((r) => r.student_id)]).size;

  // The teacher's announcements to the class (migration 0005), newest first.
  const { data: announcementRows, error: announcementsError } = await db
    .from("announcements")
    .select("id, text, created_at")
    .eq("session_id", sessionId)
    .order("created_at", { ascending: false })
    .returns<{ id: string; text: string; created_at: string }[]>();
  if (announcementsError) throw announcementsError;
  const announcements = announcementRows.map((a) => ({ id: a.id, text: a.text, createdAt: a.created_at }));

  // Hints the teacher sent (class-wide and personal; migrations 0003-0004), newest first.
  const { data: hintRows, error: hintsError } = await db
    .from("class_hints")
    .select("id, problem_id, student_id, text, source, created_at")
    .eq("session_id", sessionId)
    .order("created_at", { ascending: false })
    .returns<{ id: string; problem_id: string; student_id: string | null; text: string; source: ClassHint["source"]; created_at: string }[]>();
  if (hintsError) throw hintsError;
  const classHints: ClassHint[] = hintRows.map((h) => ({
    id: h.id,
    problemId: h.problem_id,
    studentId: h.student_id,
    text: h.text,
    source: h.source,
    createdAt: h.created_at,
  }));

  return {
    session: {
      id: session.id,
      status: session.status,
      createdAt: session.created_at,
      topic: session.topics,
      class: { id: session.classes.id, name: session.classes.name, joinCode: session.classes.join_code },
      problems: problems.map(({ id, type, title, position, topicId }) => ({ id, type, title, position, topicId })),
    },
    activeStudents,
    problems,
    misconceptions,
    stuck,
    ahead,
    students: classStudents,
    classHints,
    announcements,
    generatedAt: new Date().toISOString(),
  };
}
