import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { evaluatedLines, type BlockStatus, type StudentLine } from "@/lib/ai/blocks-evaluation";
import type { ExplanationRating, ProblemType, TopicId, WrappedData } from "@/lib/contracts";
import { getSupabase } from "@/lib/supabase/server";
import { computeWrapped, type WrappedEvaluation, type WrappedFacts, type WrappedInput, type WrappedProblem } from "@/lib/wrapped/compute";
import { templateCopy, type CopyContext, type WrappedCopy } from "@/lib/wrapped/copy";
import { generateWrappedCopy } from "@/lib/wrapped/generate";
import { buildWrappedData, type WrappedViewer } from "@/lib/wrapped/view";

/*
 * Wrapped, data access: reads a session's rows, turns them into
 * `WrappedInput` (compute.ts), and keeps the `session_wrapped` row (close
 * time, teacher's step and settings, cached AI copy).
 */

export type WrappedRow = {
  session_id: string;
  closed_at: string;
  step: number;
  finished: boolean;
  hide_names: boolean;
  blooper_choice: number;
  revision: number;
  copy: WrappedCopy | null;
};

type SessionRow = { id: string; class_id: string; status: "active" | "closed"; created_at: string; classes: { name: string } | null };
type ProblemRow = {
  position: number;
  problems: {
    id: string;
    type: ProblemType;
    title: string;
    statement: string;
    topic_id: TopicId;
    solution_lines: string[] | null;
  } | null;
};
type EvaluationRow = {
  id: string;
  student_id: string;
  problem_id: string;
  answer: { lines?: StudentLine[]; explanations?: string[] } | null;
  result: { studentLines?: BlockStatus[]; lines?: { index: number; rating: ExplanationRating }[] } | null;
  solved: boolean;
  created_at: string;
};

const PAGE = 1000;

/** PostgREST returns at most 1000 rows per request: read every page. */
async function readAll<T>(page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await page(from, from + PAGE - 1);
    if (error) throw error;
    rows.push(...(data ?? []));
    if (!data || data.length < PAGE) return rows;
  }
}

export type LoadedSession = { id: string; classId: string; className: string; status: "active" | "closed"; createdAt: string };

export async function loadSession(db: SupabaseClient, sessionId: string): Promise<LoadedSession | null> {
  const { data, error } = await db
    .from("sessions")
    .select("id, class_id, status, created_at, classes(name)")
    .eq("id", sessionId)
    .maybeSingle<SessionRow>();
  if (error) throw error;
  if (!data) return null;
  return { id: data.id, classId: data.class_id, className: data.classes?.name ?? "", status: data.status, createdAt: data.created_at };
}

export async function loadWrappedRow(db: SupabaseClient, sessionId: string): Promise<WrappedRow | null> {
  const { data, error } = await db
    .from("session_wrapped")
    .select("session_id, closed_at, step, finished, hide_names, blooper_choice, revision, copy")
    .eq("session_id", sessionId)
    .maybeSingle<WrappedRow>();
  if (error) throw error;
  return data;
}

/**
 * The row of a closed session, created if missing (a session closed before
 * the Wrapped existed: its close time is unknown, so it is now).
 */
export async function ensureWrappedRow(db: SupabaseClient, sessionId: string): Promise<WrappedRow> {
  const existing = await loadWrappedRow(db, sessionId);
  if (existing) return existing;
  const { error } = await db.from("session_wrapped").upsert({ session_id: sessionId }, { onConflict: "session_id", ignoreDuplicates: true });
  if (error) throw error;
  const created = await loadWrappedRow(db, sessionId);
  if (!created) throw new Error("session_wrapped row missing after insert");
  return created;
}

export async function loadWrappedInput(db: SupabaseClient, session: LoadedSession, closedAt: string): Promise<WrappedInput> {
  const id = session.id;
  const [problemRows, evaluationRows, progressRows, personalRows, diagnosisRows, catalogRows, studentRows] = await Promise.all([
    db
      .from("session_problems")
      .select("position, problems(id, type, title, statement, topic_id, solution_lines)")
      .eq("session_id", id)
      .returns<ProblemRow[]>(),
    readAll<EvaluationRow>((from, to) =>
      db
        .from("evaluations")
        .select("id, student_id, problem_id, answer, result, solved, created_at")
        .eq("session_id", id)
        .order("created_at")
        .order("id")
        .range(from, to),
    ),
    db
      .from("student_progress")
      .select("student_id, problem_id, solved, hints_shown")
      .eq("session_id", id)
      .returns<{ student_id: string; problem_id: string; solved: boolean; hints_shown: number }[]>(),
    db
      .from("class_hints")
      .select("student_id, problem_id")
      .eq("session_id", id)
      .not("student_id", "is", null)
      .returns<{ student_id: string; problem_id: string }[]>(),
    readAll<{ student_id: string; misconception_code: string }>((from, to) =>
      db
        .from("diagnoses")
        .select("student_id, misconception_code, evaluations!inner(session_id)")
        .eq("evaluations.session_id", id)
        .order("id")
        .range(from, to),
    ),
    db.from("misconceptions").select("code, concept, description, topic_id").returns<
      { code: string; concept: string; description: string; topic_id: TopicId }[]
    >(),
    db
      .from("students")
      .select("id, name, is_simulated")
      .eq("class_id", session.classId)
      .returns<{ id: string; name: string; is_simulated: boolean }[]>(),
  ]);
  for (const result of [problemRows, progressRows, personalRows, catalogRows, studentRows]) {
    if (result.error) throw result.error;
  }

  const problems: WrappedProblem[] = (problemRows.data ?? []).flatMap(({ position, problems: p }) =>
    p
      ? [{ id: p.id, title: p.title, type: p.type, topicId: p.topic_id, statement: p.statement, solutionLines: p.solution_lines ?? [], position }]
      : [],
  );
  const typeOf = new Map(problems.map((p) => [p.id, p.type]));

  const evaluations: WrappedEvaluation[] = evaluationRows.map((row) => {
    const type = typeOf.get(row.problem_id) ?? "blocks";
    if (type === "blocks") {
      const lines = evaluatedLines(row.answer?.lines ?? []);
      const statuses = row.result?.studentLines ?? [];
      return {
        id: row.id,
        studentId: row.student_id,
        problemId: row.problem_id,
        createdAt: row.created_at,
        solved: row.solved,
        lines,
        // A result that does not fit the lines is ignored for status counts.
        blockStatuses: statuses.length === lines.length ? statuses : [],
        ratings: null,
      };
    }
    return {
      id: row.id,
      studentId: row.student_id,
      problemId: row.problem_id,
      createdAt: row.created_at,
      solved: row.solved,
      lines: [],
      blockStatuses: null,
      ratings: (row.result?.lines ?? []).toSorted((a, b) => a.index - b.index).map((l) => l.rating),
    };
  });

  return {
    session: { createdAt: session.createdAt, closedAt },
    problems,
    students: (studentRows.data ?? []).map((s) => ({ id: s.id, name: s.name, simulated: s.is_simulated })),
    evaluations,
    progress: (progressRows.data ?? []).map((p) => ({ studentId: p.student_id, problemId: p.problem_id, solved: p.solved, hintsShown: p.hints_shown })),
    personalHints: (personalRows.data ?? []).map((h) => ({ studentId: h.student_id, problemId: h.problem_id })),
    diagnoses: diagnosisRows.map((d) => ({ studentId: d.student_id, code: d.misconception_code })),
    catalog: (catalogRows.data ?? []).map((m) => ({ code: m.code, concept: m.concept, description: m.description, topicId: m.topic_id })),
  };
}

export function copyContext(facts: WrappedFacts, input: WrappedInput): CopyContext {
  return { facts, problems: input.problems, names: input.students.map((s) => s.name) };
}

/**
 * The Wrapped of a closed session for one viewer. With `generate` (teacher
 * only) the AI writes the texts the first time and they are cached; without
 * it (students) the cached texts are used, or the templates until they exist.
 */
export async function getWrapped(
  session: LoadedSession,
  row: WrappedRow,
  viewer: WrappedViewer,
  options: { generate: boolean },
): Promise<WrappedData> {
  const db = getSupabase();
  const input = await loadWrappedInput(db, session, row.closed_at);
  const facts = computeWrapped(input);
  const ctx = copyContext(facts, input);

  let copy = row.copy;
  let current = row;
  if (!copy && options.generate) {
    copy = await generateWrappedCopy(ctx);
    if (copy.source === "ai") {
      // Keep the first copy if two teacher screens generated at once.
      const { data, error } = await db
        .from("session_wrapped")
        .update({ copy, revision: row.revision + 1, updated_at: new Date().toISOString() })
        .eq("session_id", session.id)
        .is("copy", null)
        .select("session_id, closed_at, step, finished, hide_names, blooper_choice, revision, copy")
        .maybeSingle<WrappedRow>();
      if (error) throw error;
      current = data ?? (await loadWrappedRow(db, session.id)) ?? row;
      copy = current.copy ?? copy;
    }
  }

  return buildWrappedData(
    facts,
    copy ?? templateCopy(ctx),
    {
      step: current.step,
      finished: current.finished,
      hideNames: current.hide_names,
      revision: current.revision,
      blooperChoice: current.blooper_choice,
    },
    { sessionId: session.id, className: session.className, closedAt: current.closed_at, problems: input.problems },
    viewer,
  );
}
