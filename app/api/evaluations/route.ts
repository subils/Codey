import {
  evaluatedLines,
  evaluationCacheKey,
  fitsLines,
  toBlockStatuses,
  type BlocksLineResult,
  type CatalogEntry,
} from "@/lib/ai/blocks-evaluation";
import { evaluateBlocks } from "@/lib/ai/evaluate-blocks";
import { generateHint } from "@/lib/ai/generate-hint";
import { fail, ok } from "@/lib/api-response";
import { EvaluationInput, HINT_STREAK_THRESHOLD, type EvaluationData } from "@/lib/contracts";
import { firstIssue, readJson, routeError } from "@/lib/route-errors";
import { getStudentId } from "@/lib/session";
import { getSupabase } from "@/lib/supabase/server";

export const maxDuration = 60;

type ProblemRow = {
  id: string;
  type: "blocks" | "explain";
  topic_id: string;
  statement: string;
  solution_lines: string[] | null;
  target_misconceptions: string[];
};
type ProgressRow = { wrong_streak: number; hints_shown: number; solved: boolean };
type MemoryRow = { misconception_code: string; confidence: number; evidence_count: number; resolved: boolean };

/** Memory update rules (student_misconceptions). */
const MEMORY = {
  /** New evidence pushes confidence up, never above 1. */
  raise: (old: number, observed: number) => Math.min(1, Math.max(old, observed) * 0.85 + 0.15),
  /** Solving a problem that targets the misconception lowers it. */
  lower: (old: number) => Math.max(0, old - 0.25),
  /** Below this, the misconception counts as resolved. */
  resolvedBelow: 0.3,
};

/**
 * POST /api/evaluations — evaluates a blocks program (docs/PLAN.md, "Cómo se
 * evalúa un programa de bloques").
 *
 * 1. Student cookie + problem must belong to the active session of their class.
 * 2. Result: evaluation cache (same normalized program ⇒ same result, no AI),
 *    otherwise evaluateBlocks() (empty program and exact match skip the AI);
 *    AI results go into the cache.
 * 3. Wrong-block streak: the added block `incorrect` ⇒ +1, `ok` ⇒ 0. At 3 the
 *    AI writes a hint (anti-solution guard inside generateHint) and the streak
 *    restarts.
 * 4. Persists the evaluation, heatmap rows (latest status per line), progress,
 *    diagnosis and the student's memory.
 * 5. Responds ONLY with EvaluationData: block statuses, solved, streak, hint.
 *    Never the solution, the reasoning or the misconception.
 */
export async function POST(request: Request) {
  try {
    const studentId = await getStudentId();
    if (!studentId) return fail("Join a class first.", 401);

    const body = await readJson(request);
    if (body === null) return fail("Send the program as JSON.", 400);
    const parsed = EvaluationInput.safeParse(body);
    if (!parsed.success) return fail(firstIssue(parsed.error), 400);
    const input = parsed.data;

    const db = getSupabase();

    // --- Who and where -----------------------------------------------------
    const { data: student, error: studentError } = await db
      .from("students")
      .select("id, class_id")
      .eq("id", studentId)
      .maybeSingle<{ id: string; class_id: string }>();
    if (studentError) throw studentError;
    if (!student) return fail("Join a class first.", 401);

    const { data: session, error: sessionError } = await db
      .from("sessions")
      .select("id")
      .eq("class_id", student.class_id)
      .eq("status", "active")
      .maybeSingle<{ id: string }>();
    if (sessionError) throw sessionError;
    if (!session) return fail("Your class has no active session right now.", 409);

    const { data: link, error: linkError } = await db
      .from("session_problems")
      .select("problem_id")
      .eq("session_id", session.id)
      .eq("problem_id", input.problemId)
      .maybeSingle();
    if (linkError) throw linkError;
    if (!link) return fail("That problem is not part of your class session.", 404);

    const { data: problem, error: problemError } = await db
      .from("problems")
      .select("id, type, topic_id, statement, solution_lines, target_misconceptions")
      .eq("id", input.problemId)
      .single<ProblemRow>();
    if (problemError) throw problemError;
    if (problem.type !== "blocks" || !problem.solution_lines) {
      return fail("This problem is answered by explaining code, not with blocks.", 400);
    }
    const solutionLines = problem.solution_lines;

    const lines = evaluatedLines(input.lines);
    const progressKey = { session_id: session.id, student_id: student.id, problem_id: problem.id };

    const { data: progressRow, error: progressError } = await db
      .from("student_progress")
      .select("wrong_streak, hints_shown, solved")
      .match(progressKey)
      .maybeSingle<ProgressRow>();
    if (progressError) throw progressError;
    const progress: ProgressRow = progressRow ?? { wrong_streak: 0, hints_shown: 0, solved: false };

    // Nothing built yet: nothing to evaluate or store.
    if (lines.length === 0) {
      return ok<EvaluationData>({ blocks: [], solved: false, wrongStreak: progress.wrong_streak, hint: null });
    }

    const { data: catalogRows, error: catalogError } = await db
      .from("misconceptions")
      .select("code, concept, description")
      .eq("topic_id", problem.topic_id)
      .returns<CatalogEntry[]>();
    if (catalogError) throw catalogError;
    const catalog = catalogRows;

    // --- Evaluate: cache first, then exact/AI ------------------------------------
    const codeHash = evaluationCacheKey(lines);
    const { data: cached, error: cacheError } = await db
      .from("evaluation_cache")
      .select("result")
      .eq("problem_id", problem.id)
      .eq("code_hash", codeHash)
      .maybeSingle<{ result: BlocksLineResult }>();
    if (cacheError) throw cacheError;

    let result: BlocksLineResult;
    let source: "ai" | "exact" | "cache";
    if (cached && fitsLines(cached.result, lines)) {
      result = cached.result;
      source = "cache";
    } else {
      const evaluation = await evaluateBlocks({
        statement: problem.statement,
        solutionLines,
        studentLines: input.lines,
        misconceptions: catalog,
      });
      const { source: evaluationSource, ...lineResult } = evaluation;
      result = lineResult;
      source = evaluationSource;
      if (source === "ai") {
        const { error } = await db
          .from("evaluation_cache")
          .upsert({ problem_id: problem.id, code_hash: codeHash, result }, { onConflict: "problem_id,code_hash" });
        if (error) console.error("[evaluations] cache write failed:", error.message);
      }
    }

    const blocks = toBlockStatuses(result, lines);

    // --- Wrong-block streak and hint ---------------------------------------------
    const addedStatus = input.addedBlockId ? blocks.find((b) => b.blockId === input.addedBlockId)?.status : undefined;
    let wrongStreak = progress.wrong_streak;
    if (result.solved) wrongStreak = 0;
    else if (addedStatus === "incorrect") wrongStreak += 1;
    else if (addedStatus === "ok") wrongStreak = 0;

    const currentMisconception = result.misconception
      ? catalog.find((m) => m.code === result.misconception?.code) ?? null
      : null;

    let hint: string | null = null;
    let hintsShown = progress.hints_shown;
    if (!result.solved && wrongStreak >= HINT_STREAK_THRESHOLD) {
      const [{ data: memoryRows, error: memoryError }, { data: hintRows, error: hintsError }] = await Promise.all([
        db
          .from("student_misconceptions")
          .select("misconception_code, evidence_count, misconceptions(code, concept, description)")
          .eq("student_id", student.id)
          .eq("resolved", false)
          .returns<{ misconception_code: string; evidence_count: number; misconceptions: CatalogEntry | null }[]>(),
        db
          .from("hints")
          .select("text")
          .eq("session_id", session.id)
          .eq("student_id", student.id)
          .eq("problem_id", problem.id)
          .order("created_at")
          .returns<{ text: string }[]>(),
      ]);
      if (memoryError) throw memoryError;
      if (hintsError) throw hintsError;

      const generated = await generateHint({
        statement: problem.statement,
        solutionLines,
        lines,
        evaluation: result,
        currentMisconception,
        pastMisconceptions: memoryRows.flatMap((m) =>
          m.misconceptions ? [{ ...m.misconceptions, evidenceCount: m.evidence_count }] : [],
        ),
        previousHints: hintRows.map((h) => h.text),
      });
      if (generated) {
        hint = generated.text;
        hintsShown += 1;
        const { error } = await db
          .from("hints")
          .insert({ session_id: session.id, student_id: student.id, problem_id: problem.id, text: hint });
        if (error) throw error;
      }
      // The streak restarts after a hint attempt (also when the guard
      // discarded it), so the AI is not called again on every block.
      wrongStreak = 0;
    }

    // --- Persist -------------------------------------------------------------------
    const now = new Date().toISOString();
    const { data: evaluationRow, error: evaluationError } = await db
      .from("evaluations")
      .insert({
        session_id: session.id,
        student_id: student.id,
        problem_id: problem.id,
        answer: { code: input.code, lines: input.lines },
        result: { ...result, source },
        solved: result.solved,
        source,
      })
      .select("id")
      .single<{ id: string }>();
    if (evaluationError) throw evaluationError;

    const writes: PromiseLike<{ error: { message: string } | null }>[] = [
      db.from("line_results").upsert(
        result.solutionLines.map((status, lineIndex) => ({ ...progressKey, line_index: lineIndex, status, updated_at: now })),
        { onConflict: "session_id,problem_id,student_id,line_index" },
      ),
      db.from("student_progress").upsert(
        { ...progressKey, wrong_streak: wrongStreak, hints_shown: hintsShown, solved: progress.solved || result.solved, updated_at: now },
        { onConflict: "session_id,student_id,problem_id" },
      ),
    ];
    if (result.misconception) {
      writes.push(
        db.from("diagnoses").insert({
          evaluation_id: evaluationRow.id,
          student_id: student.id,
          misconception_code: result.misconception.code,
          confidence: result.misconception.confidence,
          reasoning: result.reasoning,
        }),
      );
    }
    for (const { error } of await Promise.all(writes)) if (error) throw error;

    await updateMemory(student.id, result, problem.target_misconceptions, now);

    return ok<EvaluationData>({ blocks, solved: result.solved, wrongStreak, hint });
  } catch (error) {
    return routeError(error, "evaluations");
  }
}

/**
 * Student memory (student_misconceptions):
 * - a diagnosed misconception gains evidence and confidence, unresolved;
 * - solving a problem lowers the misconceptions it targets; below 0.3 they
 *   count as resolved (docs/PLAN.md, phase 3).
 */
async function updateMemory(studentId: string, result: BlocksLineResult, targets: readonly string[], now: string) {
  const db = getSupabase();
  const codes = new Set<string>();
  if (result.misconception) codes.add(result.misconception.code);
  if (result.solved) targets.forEach((code) => codes.add(code));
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
  if (result.misconception) {
    const { code, confidence } = result.misconception;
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
  if (result.solved) {
    for (const code of targets) {
      const old = existing.get(code);
      if (!old || old.resolved) continue; // nothing to lower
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
