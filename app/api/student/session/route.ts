import { fail, ok } from "@/lib/api-response";
import {
  deriveVariables,
  type StudentProblem,
  type StudentSessionData,
  type Topic,
  type TopicId,
  type WrappedPointer,
} from "@/lib/contracts";
import { routeError } from "@/lib/route-errors";
import { clearStudentSession, getStudentId } from "@/lib/session";
import { getSupabase } from "@/lib/supabase/server";

type StudentRow = { id: string; name: string; class_id: string; classes: { name: string } | null };
type SessionRow = { id: string; topics: { id: TopicId; name: string; position: number } | null };
type SessionProblemRow = {
  position: number;
  problems: {
    id: string;
    type: "blocks" | "explain";
    title: string;
    statement: string;
    difficulty: number;
    topic_id: TopicId;
    solution_lines: string[] | null; // server-side only: used to derive variable names
    code_lines: string[] | null;
  } | null;
};
type ClassHintRow = { problem_id: string; student_id: string | null; text: string; created_at: string };
type HintRow = { problem_id: string; text: string; created_at: string };
type ProgressRow = { problem_id: string; solved: boolean; wrong_streak: number; hints_shown: number };

/** A Wrapped older than this is over even if the teacher never finished it. */
const WRAPPED_LIFETIME_MS = 2 * 60 * 60 * 1000;

/**
 * The Wrapped the class is watching right now: the latest one of the class,
 * not finished and closed recently. Students follow its step with the 3 s
 * polling of the waiting screen.
 */
async function liveWrapped(classId: string): Promise<WrappedPointer | null> {
  const { data, error } = await getSupabase()
    .from("session_wrapped")
    .select("session_id, step, revision, finished, closed_at, sessions!inner(class_id)")
    .eq("sessions.class_id", classId)
    .gte("closed_at", new Date(Date.now() - WRAPPED_LIFETIME_MS).toISOString())
    .order("closed_at", { ascending: false })
    .limit(1)
    .returns<{ session_id: string; step: number; revision: number; finished: boolean }[]>();
  if (error) throw error;
  const latest = data[0];
  if (!latest || latest.finished) return null;
  return { sessionId: latest.session_id, step: latest.step, revision: latest.revision };
}

/**
 * GET /api/student/session
 * The active session of the student's class and its problems. NEVER returns
 * solution_lines or reference_explanations: only variable names derived from
 * the solution (blocks) or the code to explain (explain).
 * Only the problems of the session's current topic: when the teacher moves
 * the class to another topic, the worksheet follows. Each problem carries the
 * hints the teacher sent on it (to the class, or to this student only) and
 * Codey's own hints for this student, oldest first.
 * Without an active session, `wrapped` points to the Wrapped the teacher is
 * showing (if any), so the waiting screen turns into it.
 */
export async function GET() {
  try {
    const studentId = await getStudentId();
    if (!studentId) return fail("Join a class first.", 401);

    const db = getSupabase();
    const { data: student, error: studentError } = await db
      .from("students")
      .select("id, name, class_id, classes(name)")
      .eq("id", studentId)
      .maybeSingle<StudentRow>();
    if (studentError) throw studentError;
    if (!student) {
      // The cookie points to a student that no longer exists (e.g. reseeded).
      await clearStudentSession();
      return fail("Join a class first.", 401);
    }

    const base = {
      student: { id: student.id, name: student.name },
      class: { name: student.classes?.name ?? "" },
    };

    const { data: session, error: sessionError } = await db
      .from("sessions")
      .select("id, topics(id, name, position)")
      .eq("class_id", student.class_id)
      .eq("status", "active")
      .maybeSingle<SessionRow>();
    if (sessionError) throw sessionError;
    if (!session || !session.topics) {
      return ok<StudentSessionData>({ ...base, session: null, wrapped: await liveWrapped(student.class_id) });
    }

    const [
      { data: rows, error: problemsError },
      { data: progressRows, error: progressError },
      { data: classHintRows, error: classHintsError },
      { data: hintRows, error: hintsError },
      { data: announcementRows, error: announcementsError },
    ] = await Promise.all([
      db
        .from("session_problems")
        .select("position, problems(id, type, title, statement, difficulty, topic_id, solution_lines, code_lines)")
        .eq("session_id", session.id)
        .order("position")
        .returns<SessionProblemRow[]>(),
      db
        .from("student_progress")
        .select("problem_id, solved, wrong_streak, hints_shown")
        .eq("session_id", session.id)
        .eq("student_id", student.id)
        .returns<ProgressRow[]>(),
      db
        .from("class_hints")
        .select("problem_id, student_id, text, created_at")
        .eq("session_id", session.id)
        .or(`student_id.is.null,student_id.eq.${student.id}`)
        .order("created_at")
        .returns<ClassHintRow[]>(),
      db
        .from("hints")
        .select("problem_id, text, created_at")
        .eq("session_id", session.id)
        .eq("student_id", student.id)
        .order("created_at")
        .returns<HintRow[]>(),
      db
        .from("announcements")
        .select("id, text, created_at")
        .eq("session_id", session.id)
        .order("created_at", { ascending: false })
        .limit(10)
        .returns<{ id: string; text: string; created_at: string }[]>(),
    ]);
    if (problemsError) throw problemsError;
    if (progressError) throw progressError;
    if (classHintsError) throw classHintsError;
    if (hintsError) throw hintsError;
    if (announcementsError) throw announcementsError;

    const group = <T,>(rows: { problem_id: string }[], pick: (row: never) => T) => {
      const map = new Map<string, T[]>();
      for (const row of rows) map.set(row.problem_id, [...(map.get(row.problem_id) ?? []), pick(row as never)]);
      return map;
    };
    const teacherHints = group(classHintRows, (h: ClassHintRow) => ({
      text: h.text,
      createdAt: h.created_at,
      personal: h.student_id !== null,
    }));
    const codeyHints = group(hintRows, (h: HintRow) => ({ text: h.text, createdAt: h.created_at }));

    const progressByProblem = new Map(progressRows.map((p) => [p.problem_id, p]));

    const problems = rows.flatMap<StudentProblem>(({ position, problems: p }) => {
      if (!p || p.topic_id !== session.topics?.id) return [];
      const progress = progressByProblem.get(p.id);
      const common = {
        id: p.id,
        title: p.title,
        statement: p.statement,
        difficulty: p.difficulty,
        position,
        progress: {
          solved: progress?.solved ?? false,
          wrongStreak: progress?.wrong_streak ?? 0,
          hintsShown: progress?.hints_shown ?? 0,
        },
        classHints: teacherHints.get(p.id) ?? [],
        hints: codeyHints.get(p.id) ?? [],
      };
      return p.type === "blocks"
        ? [{ ...common, type: "blocks" as const, variables: deriveVariables(p.solution_lines ?? []) }]
        : [{ ...common, type: "explain" as const, codeLines: p.code_lines ?? [] }];
    });

    const topic: Topic = session.topics;
    const announcements = announcementRows.map((a) => ({ id: a.id, text: a.text, createdAt: a.created_at }));
    return ok<StudentSessionData>({ ...base, session: { id: session.id, topic, problems, announcements }, wrapped: null });
  } catch (error) {
    return routeError(error, "student/session");
  }
}
