import {
  evaluatedLines,
  evaluationCacheKey,
  fitsLines,
  isSolvedContradiction,
  toBlockStatuses,
  type BlocksLineResult,
  type CatalogEntry,
} from "@/lib/ai/blocks-evaluation";
import { deterministicEvaluation, evaluateBlocks } from "@/lib/ai/evaluate-blocks";
import { generateHint } from "@/lib/ai/generate-hint";
import { fail, ok } from "@/lib/api-response";
import { validateProgramLines } from "@/lib/blockly/validate";
import { deriveVariables, EvaluationInput, HINT_STREAK_THRESHOLD, type EvaluationData } from "@/lib/contracts";
import { alreadyDiagnosed, checkPracticeLimits, isStale, loadCatalog, resolvePractice, updateMemory } from "@/lib/practice";
import { firstIssue, readJson, routeError } from "@/lib/route-errors";
import { getSupabase } from "@/lib/supabase/server";

export const maxDuration = 60;

/** Minimum time between two hints on the same problem (overlapping requests). */
const HINT_COOLDOWN_MS = 20_000;

type ProgressRow = { wrong_streak: number; hints_shown: number; solved: boolean };

/**
 * POST /api/evaluations — evaluates a blocks program (docs/PLAN.md, "Cómo se
 * evalúa un programa de bloques").
 *
 * 1. Student cookie + problem must belong to the active session of their class.
 * 2. Result: deterministic first (empty, exact match, or the same output as
 *    the solution on every input tried: "if it works, it's right"), then the
 *    evaluation cache, then the AI (evaluateBlocks); AI results are cached.
 * 3. Wrong-block streak: the added block `incorrect` ⇒ +1, `ok` ⇒ 0. At 3 the
 *    AI writes a hint (anti-solution guard inside generateHint) and the streak
 *    restarts.
 * 4. Persists the evaluation, heatmap rows (latest status per line), progress,
 *    diagnosis and the student's memory.
 * 5. Responds ONLY with EvaluationData: block statuses, solved, streak, hint.
 *    Never the solution, the reasoning or the misconception.
 */
export async function POST(request: Request) {
  // Order of answers is the order requests ARRIVE, not the order the AI finishes.
  const receivedAt = new Date().toISOString();
  try {
    const body = await readJson(request);
    if (body === null) return fail("Send the program as JSON.", 400);
    const parsed = EvaluationInput.safeParse(body);
    if (!parsed.success) return fail(firstIssue(parsed.error), 400);
    const input = parsed.data;

    // Student cookie → active session of their class → problem in that session.
    const resolved = await resolvePractice(input.problemId);
    if (!resolved.ok) return resolved.response;
    const { student, session, problem, key: progressKey } = resolved.context;
    if (problem.type !== "blocks" || !problem.solution_lines) {
      return fail("This problem is answered by explaining code, not with blocks.", 400);
    }
    const solutionLines = problem.solution_lines;
    const db = getSupabase();
    const lines = evaluatedLines(input.lines);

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

    // Only programs Codey's blocks can produce (no free text aimed at the AI).
    const valid = validateProgramLines(lines, deriveVariables(solutionLines));
    if (!valid.ok) return fail(`Codey could not read line ${valid.index + 1} of your program.`, 400);

    // Cost and abuse limits (per student per minute, global daily AI budget).
    const limited = await checkPracticeLimits(student.id, "blocks");
    if (limited) return limited;

    const catalog = await loadCatalog(problem.topic_id);

    // --- Evaluate: deterministic first (a working program is solved, whatever
    // an older cached AI verdict says), then cache, then AI ----------------------
    const evaluationInput = {
      statement: problem.statement,
      solutionLines,
      studentLines: input.lines,
      misconceptions: catalog,
    };
    const quick = deterministicEvaluation(evaluationInput);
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
    // A cached result is reused only if it fits these lines AND the current
    // solution (the bank may have changed since it was stored).
    if (quick) {
      const { source: quickSource, ...lineResult } = quick;
      result = lineResult;
      source = quickSource;
    } else if (cached && fitsLines(cached.result, lines) && cached.result.solutionLines.length === solutionLines.length) {
      result = cached.result;
      source = "cache";
    } else {
      const evaluation = await evaluateBlocks(evaluationInput);
      const { source: evaluationSource, ...lineResult } = evaluation;
      result = lineResult;
      source = evaluationSource;
      // Contradictory results (all green but not solved) are not cached: the
      // next attempt must be judged again, not served the same contradiction.
      if (source === "ai" && !isSolvedContradiction(result)) {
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
          .select("text, created_at")
          .eq("session_id", session.id)
          .eq("student_id", student.id)
          .eq("problem_id", problem.id)
          .order("created_at")
          .returns<{ text: string; created_at: string }[]>(),
      ]);
      if (memoryError) throw memoryError;
      if (hintsError) throw hintsError;

      // Overlapping requests can both see the streak at 3 before the first one
      // resets it: one hint per problem every HINT_COOLDOWN_MS at most.
      const lastHint = hintRows.at(-1);
      const tooSoon = lastHint && Date.now() - new Date(lastHint.created_at).getTime() < HINT_COOLDOWN_MS;

      const generated = tooSoon ? null : await generateHint({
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
      }
      // The streak restarts after a hint attempt (also when the guard
      // discarded it), so the AI is not called again on every block.
      wrongStreak = 0;
    }

    // --- Persist -------------------------------------------------------------------
    const now = receivedAt;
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

    // An older request that finishes after a newer one must not overwrite the
    // heatmap or progress with an older program (but a solve is never lost).
    const stale = await isStale(progressKey, receivedAt);
    const writes: PromiseLike<{ error: { message: string } | null }>[] = [];
    if (!stale) {
      writes.push(
        db.from("line_results").upsert(
          result.solutionLines.map((status, lineIndex) => ({ ...progressKey, line_index: lineIndex, status, updated_at: now })),
          { onConflict: "session_id,problem_id,student_id,line_index" },
        ),
        db.from("student_progress").upsert(
          { ...progressKey, wrong_streak: wrongStreak, hints_shown: hintsShown, solved: progress.solved || result.solved, updated_at: now },
          { onConflict: "session_id,student_id,problem_id" },
        ),
      );
    } else if (result.solved && !progress.solved) {
      writes.push(db.from("student_progress").update({ solved: true }).match(progressKey));
    }
    if (hint) {
      // Stored with the rest, after the evaluation: no orphan hint if the
      // function were cut short earlier.
      writes.push(db.from("hints").insert({ ...progressKey, text: hint }));
    }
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

    // Solving lowers the targeted misconceptions only the FIRST time, so
    // re-sending a solved answer does not mark them resolved without new evidence.
    const firstSolve = result.solved && !progress.solved;
    // The same misconception on the same problem and session counts as
    // evidence once, not once per block.
    const repeated = result.misconception
      ? await alreadyDiagnosed(progressKey, result.misconception.code, evaluationRow.id)
      : false;
    await updateMemory(
      student.id,
      { misconception: result.misconception, solved: firstSolve, repeated },
      problem.target_misconceptions,
      now,
    );

    return ok<EvaluationData>({ blocks, solved: result.solved, wrongStreak, hint });
  } catch (error) {
    return routeError(error, "evaluations");
  }
}
