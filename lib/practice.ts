import "server-only";

import type { CatalogEntry } from "@/lib/ai/blocks-evaluation";
import { fail } from "@/lib/api-response";
import { getStudentId } from "@/lib/session";
import { getSupabase } from "@/lib/supabase/server";

/*
 * Shared server logic of the student practice routes
 * (POST /api/evaluations and POST /api/explanations).
 */

export type PracticeProblem = {
  id: string;
  type: "blocks" | "explain";
  topic_id: string;
  statement: string;
  target_misconceptions: string[];
  solution_lines: string[] | null;
  code_lines: string[] | null;
  reference_explanations: string[] | null;
};

export type PracticeContext = {
  student: { id: string; class_id: string };
  session: { id: string };
  problem: PracticeProblem;
  /** Primary key of student_progress / prefix of line_results. */
  key: { session_id: string; student_id: string; problem_id: string };
};

type Resolved = { ok: true; context: PracticeContext } | { ok: false; response: ReturnType<typeof fail> };

/**
 * Student cookie → student → active session of their class → problem, which
 * must belong to that session. Returns the context or the error response.
 */
export async function resolvePractice(problemId: string): Promise<Resolved> {
  const denied = (message: string, status: number) => ({ ok: false as const, response: fail(message, status) });

  const studentId = await getStudentId();
  if (!studentId) return denied("Join a class first.", 401);

  const db = getSupabase();
  const { data: student, error: studentError } = await db
    .from("students")
    .select("id, class_id")
    .eq("id", studentId)
    .maybeSingle<{ id: string; class_id: string }>();
  if (studentError) throw studentError;
  if (!student) return denied("Join a class first.", 401);

  const { data: session, error: sessionError } = await db
    .from("sessions")
    .select("id")
    .eq("class_id", student.class_id)
    .eq("status", "active")
    .maybeSingle<{ id: string }>();
  if (sessionError) throw sessionError;
  if (!session) return denied("Your class has no active session right now.", 409);

  const [{ data: link, error: linkError }, { data: problem, error: problemError }] = await Promise.all([
    db.from("session_problems").select("problem_id").eq("session_id", session.id).eq("problem_id", problemId).maybeSingle(),
    db
      .from("problems")
      .select("id, type, topic_id, statement, target_misconceptions, solution_lines, code_lines, reference_explanations")
      .eq("id", problemId)
      .maybeSingle<PracticeProblem>(),
  ]);
  if (linkError) throw linkError;
  if (problemError) throw problemError;
  if (!link || !problem) return denied("That problem is not part of your class session.", 404);

  return {
    ok: true,
    context: {
      student,
      session,
      problem,
      key: { session_id: session.id, student_id: student.id, problem_id: problem.id },
    },
  };
}

/*
 * Cost and abuse limits (no schema change: counts existing rows).
 * Blockly debounces at ~1.2 s, so a student dragging non-stop stays under
 * ~50 evaluations a minute; explanations are submitted by hand.
 */
export const LIMITS = {
  evaluationsPerMinute: 40,
  explanationsPerMinute: 8,
  /** Global cap of AI-judged answers per UTC day (protects the OpenAI key). */
  aiAnswersPerDay: 4000,
} as const;

/** 429 / 503 response when a limit is hit, otherwise null. */
export async function checkPracticeLimits(studentId: string, kind: "blocks" | "explain") {
  const db = getSupabase();
  const minuteAgo = new Date(Date.now() - 60_000).toISOString();
  const dayStart = new Date(new Date().toISOString().slice(0, 10) + "T00:00:00.000Z").toISOString();

  let perStudent = db
    .from("evaluations")
    .select("id", { count: "exact", head: true })
    .eq("student_id", studentId)
    .gte("created_at", minuteAgo);
  if (kind === "explain") perStudent = perStudent.not("answer->explanations", "is", null);

  const [{ count: recent, error: recentError }, { count: today, error: todayError }] = await Promise.all([
    perStudent,
    db.from("evaluations").select("id", { count: "exact", head: true }).eq("source", "ai").gte("created_at", dayStart),
  ]);
  if (recentError) throw recentError;
  if (todayError) throw todayError;

  const limit = kind === "explain" ? LIMITS.explanationsPerMinute : LIMITS.evaluationsPerMinute;
  if ((recent ?? 0) >= limit) return fail("You are going very fast. Wait a few seconds and try again.", 429);
  if ((today ?? 0) >= LIMITS.aiAnswersPerDay) {
    console.error("[practice] daily AI budget reached");
    return fail("Codey has reached today's AI limit. Ask your teacher.", 503);
  }
  return null;
}

/**
 * True if this student already had this misconception diagnosed on this
 * problem in this session before the evaluation just stored (so the memory
 * does not count the same evidence once per block).
 */
export async function alreadyDiagnosed(
  key: PracticeContext["key"],
  code: string,
  currentEvaluationId: string,
): Promise<boolean> {
  const { count, error } = await getSupabase()
    .from("diagnoses")
    .select("id, evaluations!inner(session_id, problem_id)", { count: "exact", head: true })
    .eq("student_id", key.student_id)
    .eq("misconception_code", code)
    .eq("evaluations.session_id", key.session_id)
    .eq("evaluations.problem_id", key.problem_id)
    .neq("evaluation_id", currentEvaluationId);
  if (error) throw error;
  return (count ?? 0) > 0;
}

/**
 * True if newer results for this student and problem were stored after
 * `receivedAt` (an overlapping request that started later finished first).
 * A stale response must not overwrite the heatmap or progress with an older
 * program: the AI takes ~3.5 s and the screen sends every ~1.2 s.
 */
export async function isStale(key: PracticeContext["key"], receivedAt: string): Promise<boolean> {
  const { data, error } = await getSupabase()
    .from("student_progress")
    .select("updated_at")
    .match(key)
    .maybeSingle<{ updated_at: string }>();
  if (error) throw error;
  return data ? new Date(data.updated_at).getTime() > new Date(receivedAt).getTime() : false;
}

/** Misconception catalog of a topic (what the AI may diagnose). */
export async function loadCatalog(topicId: string): Promise<CatalogEntry[]> {
  const { data, error } = await getSupabase()
    .from("misconceptions")
    .select("code, concept, description")
    .eq("topic_id", topicId)
    .returns<CatalogEntry[]>();
  if (error) throw error;
  return data;
}

/** Memory update rules (student_misconceptions). */
export const MEMORY = {
  /** New evidence pushes confidence up, never above 1. */
  raise: (old: number, observed: number) => Math.min(1, Math.max(old, observed) * 0.85 + 0.15),
  /** Solving a problem that targets the misconception lowers it. */
  lower: (old: number) => Math.max(0, old - 0.25),
  /** Below this, the misconception counts as resolved. */
  resolvedBelow: 0.3,
};

type MemoryRow = { misconception_code: string; confidence: number; evidence_count: number; resolved: boolean };

/**
 * Student memory (student_misconceptions):
 * - a diagnosed misconception gains evidence and confidence, unresolved —
 *   once per problem and session (`repeated` = already diagnosed there: only
 *   reopens it if it had been resolved);
 * - solving a problem lowers the misconceptions it targets; below 0.3 they
 *   count as resolved (docs/PLAN.md, phase 3).
 */
export async function updateMemory(
  studentId: string,
  outcome: { misconception: { code: string; confidence: number } | null; solved: boolean; repeated?: boolean },
  targets: readonly string[],
  now: string,
): Promise<void> {
  const db = getSupabase();
  const codes = new Set<string>();
  if (outcome.misconception) codes.add(outcome.misconception.code);
  if (outcome.solved) targets.forEach((code) => codes.add(code));
  if (codes.size === 0) return;

  const { data: rows, error } = await db
    .from("student_misconceptions")
    .select("misconception_code, confidence, evidence_count, resolved")
    .eq("student_id", studentId)
    .in("misconception_code", [...codes])
    .returns<MemoryRow[]>();
  if (error) throw error;
  const existing = new Map(rows.map((r) => [r.misconception_code, r]));

  const upserts: Record<string, unknown>[] = [];
  if (outcome.misconception && outcome.repeated) {
    const old = existing.get(outcome.misconception.code);
    if (old?.resolved) {
      upserts.push({ ...old, student_id: studentId, resolved: false, updated_at: now });
    }
  } else if (outcome.misconception) {
    const { code, confidence } = outcome.misconception;
    const old = existing.get(code);
    upserts.push({
      student_id: studentId,
      misconception_code: code,
      confidence: MEMORY.raise(old?.confidence ?? 0, confidence),
      evidence_count: (old?.evidence_count ?? 0) + 1,
      resolved: false,
      updated_at: now,
    });
  }
  if (outcome.solved) {
    for (const code of targets) {
      const old = existing.get(code);
      if (!old || old.resolved || code === outcome.misconception?.code) continue;
      const confidence = MEMORY.lower(old.confidence);
      upserts.push({
        student_id: studentId,
        misconception_code: code,
        confidence,
        evidence_count: old.evidence_count,
        resolved: confidence < MEMORY.resolvedBelow,
        updated_at: now,
      });
    }
  }
  if (upserts.length === 0) return;
  const { error: upsertError } = await db
    .from("student_misconceptions")
    .upsert(upserts, { onConflict: "student_id,misconception_code" });
  if (upsertError) throw upsertError;
}
