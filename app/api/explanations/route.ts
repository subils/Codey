import { evaluateExplanations } from "@/lib/ai/evaluate-explanations";
import {
  explanationHeatStatuses,
  InvalidExplanationInputError,
  toExplanationStudentView,
} from "@/lib/ai/explanation-evaluation";
import { fail, ok } from "@/lib/api-response";
import { ExplanationInput, type ExplanationData } from "@/lib/contracts";
import { alreadyDiagnosed, checkPracticeLimits, isStale, loadCatalog, resolvePractice, updateMemory } from "@/lib/practice";
import { firstIssue, readJson, routeError } from "@/lib/route-errors";
import { getSupabase } from "@/lib/supabase/server";

export const maxDuration = 60;

/**
 * POST /api/explanations { problemId, explanations } — rates the student's
 * explanation of each code line (docs/PLAN.md, phase 3).
 *
 * 1. Student cookie + problem of type explain in the class's active session;
 *    one explanation per code line (400 otherwise).
 * 2. evaluateExplanations() (Palou, lib/ai): no AI if every line is blank;
 *    feedback that repeats the reference is retried or neutralised.
 * 3. Persists the evaluation, heatmap rows (correct / partial / wrong,
 *    blank lines as missing), progress, diagnosis and memory.
 * 4. Responds ONLY with ratings and feedback per line: never the reference
 *    explanation, the reasoning or the misconception.
 */
export async function POST(request: Request) {
  // Order of answers is the order requests ARRIVE, not the order the AI finishes.
  const receivedAt = new Date().toISOString();
  try {
    const body = await readJson(request);
    if (body === null) return fail("Send your explanations as JSON.", 400);
    const parsed = ExplanationInput.safeParse(body);
    if (!parsed.success) return fail(firstIssue(parsed.error), 400);
    const input = parsed.data;

    const resolved = await resolvePractice(input.problemId);
    if (!resolved.ok) return resolved.response;
    const { student, problem, key } = resolved.context;
    if (problem.type !== "explain" || !problem.code_lines || !problem.reference_explanations) {
      return fail("This problem is answered with blocks, not by explaining code.", 400);
    }
    if (input.explanations.length !== problem.code_lines.length) {
      return fail(`Write one explanation per line (${problem.code_lines.length} lines).`, 400);
    }

    // Every non-blank submission calls the AI: limit per student and per day.
    if (input.explanations.some((text) => text.trim().length > 0)) {
      const limited = await checkPracticeLimits(student.id, "explain");
      if (limited) return limited;
    }

    const evaluation = await evaluateExplanations({
      statement: problem.statement,
      codeLines: problem.code_lines,
      referenceExplanations: problem.reference_explanations,
      explanations: input.explanations,
      misconceptions: await loadCatalog(problem.topic_id),
    });
    const { source, ...result } = evaluation;
    const view = toExplanationStudentView(result);

    // Every line blank: feedback only, nothing to store.
    if (source === "empty") return ok<ExplanationData>(view);

    const db = getSupabase();
    const now = receivedAt;

    const { data: progress, error: progressError } = await db
      .from("student_progress")
      .select("solved")
      .match(key)
      .maybeSingle<{ solved: boolean }>();
    if (progressError) throw progressError;

    const { data: evaluationRow, error: evaluationError } = await db
      .from("evaluations")
      .insert({
        ...key,
        answer: { explanations: input.explanations },
        result: { ...result, source },
        solved: result.solved,
        source: "ai",
      })
      .select("id")
      .single<{ id: string }>();
    if (evaluationError) throw evaluationError;

    // An older request that finishes after a newer one must not overwrite the
    // heatmap or progress with an older answer (but a solve is never lost).
    const stale = await isStale(key, receivedAt);
    const writes: PromiseLike<{ error: { message: string } | null }>[] = [];
    if (!stale) {
      writes.push(
        db.from("line_results").upsert(
          explanationHeatStatuses(result, input.explanations).map((status, lineIndex) => ({
            ...key,
            line_index: lineIndex,
            status,
            updated_at: now,
          })),
          { onConflict: "session_id,problem_id,student_id,line_index" },
        ),
        db
          .from("student_progress")
          .upsert(
            { ...key, solved: (progress?.solved ?? false) || result.solved, updated_at: now },
            { onConflict: "session_id,student_id,problem_id" },
          ),
      );
    } else if (result.solved && !(progress?.solved ?? false)) {
      writes.push(db.from("student_progress").update({ solved: true }).match(key));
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
    const firstSolve = result.solved && !(progress?.solved ?? false);
    // The same misconception on the same problem and session counts as
    // evidence once, not once per block.
    const repeated = result.misconception
      ? await alreadyDiagnosed(key, result.misconception.code, evaluationRow.id)
      : false;
    await updateMemory(
      student.id,
      { misconception: result.misconception, solved: firstSolve, repeated },
      problem.target_misconceptions,
      now,
    );

    return ok<ExplanationData>(view);
  } catch (error) {
    if (error instanceof InvalidExplanationInputError) return fail("Write one explanation per line.", 400);
    return routeError(error, "explanations");
  }
}
