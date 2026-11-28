import type { CatalogEntry } from "@/lib/ai/blocks-evaluation";
import { evaluateExplanations } from "@/lib/ai/evaluate-explanations";
import { explanationHeatStatuses, toExplanationStudentView } from "@/lib/ai/explanation-evaluation";
import { fail, ok } from "@/lib/api-response";
import { ExplanationInput, type ExplanationData } from "@/lib/contracts";
import { firstIssue, readJson, routeError } from "@/lib/route-errors";
import { getStudentId } from "@/lib/session";
import { updateStudentMemory } from "@/lib/student-memory";
import { getSupabase } from "@/lib/supabase/server";

export const maxDuration = 60;

type ProblemRow = {
  id: string;
  type: "blocks" | "explain";
  topic_id: string;
  statement: string;
  code_lines: string[] | null;
  reference_explanations: string[] | null;
  target_misconceptions: string[];
};

/**
 * POST /api/explanations — rates the student's explanation of each code line
 * (docs/PLAN.md). Same flow as POST /api/evaluations:
 *
 * 1. Student cookie + problem must belong to the active session of their
 *    class and be an `explain` problem; one explanation per code line.
 * 2. evaluateExplanations(): all blank ⇒ fixed result without AI and nothing
 *    stored; otherwise the AI rates each line with feedback that never gives
 *    the reference.
 * 3. Persists the evaluation, heatmap rows (rating per code line, blank =
 *    missing), progress, diagnosis and the student's memory.
 * 4. Responds ONLY with ExplanationData: rating and feedback per line, solved.
 *    Never the reference explanations, the reasoning or the misconception.
 */
export async function POST(request: Request) {
  try {
    const studentId = await getStudentId();
    if (!studentId) return fail("Join a class first.", 401);

    const body = await readJson(request);
    if (body === null) return fail("Send the explanations as JSON.", 400);
    const parsed = ExplanationInput.safeParse(body);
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
      .select("id, type, topic_id, statement, code_lines, reference_explanations, target_misconceptions")
      .eq("id", input.problemId)
      .single<ProblemRow>();
    if (problemError) throw problemError;
    if (problem.type !== "explain" || !problem.code_lines || !problem.reference_explanations) {
      return fail("This problem is answered with blocks, not by explaining code.", 400);
    }
    if (input.explanations.length !== problem.code_lines.length) {
      return fail(`Write one explanation per line (${problem.code_lines.length} lines).`, 400);
    }

    const { data: catalog, error: catalogError } = await db
      .from("misconceptions")
      .select("code, concept, description")
      .eq("topic_id", problem.topic_id)
      .returns<CatalogEntry[]>();
    if (catalogError) throw catalogError;

    // --- Evaluate ------------------------------------------------------------------
    const evaluation = await evaluateExplanations({
      statement: problem.statement,
      codeLines: problem.code_lines,
      referenceExplanations: problem.reference_explanations,
      explanations: input.explanations,
      misconceptions: catalog,
    });
    const { source: evaluationSource, ...result } = evaluation;
    // Nothing written yet: nothing to store (same as an empty blocks program),
    // so an accidental blank send does not wipe the student's heatmap rows.
    if (evaluationSource === "empty") return ok<ExplanationData>(toExplanationStudentView(result));

    // --- Persist -------------------------------------------------------------------
    const now = new Date().toISOString();
    const progressKey = { session_id: session.id, student_id: student.id, problem_id: problem.id };

    const { data: progressRow, error: progressError } = await db
      .from("student_progress")
      .select("solved")
      .match(progressKey)
      .maybeSingle<{ solved: boolean }>();
    if (progressError) throw progressError;

    const { data: evaluationRow, error: evaluationError } = await db
      .from("evaluations")
      .insert({
        session_id: session.id,
        student_id: student.id,
        problem_id: problem.id,
        answer: { explanations: input.explanations },
        result: { ...result, source: evaluationSource },
        solved: result.solved,
        source: "ai",
      })
      .select("id")
      .single<{ id: string }>();
    if (evaluationError) throw evaluationError;

    const statuses = explanationHeatStatuses(result, input.explanations);
    const writes: PromiseLike<{ error: { message: string } | null }>[] = [
      db.from("line_results").upsert(
        statuses.map((status, lineIndex) => ({ ...progressKey, line_index: lineIndex, status, updated_at: now })),
        { onConflict: "session_id,problem_id,student_id,line_index" },
      ),
      db.from("student_progress").upsert(
        { ...progressKey, solved: (progressRow?.solved ?? false) || result.solved, updated_at: now },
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

    // Solving lowers the targeted misconceptions only the FIRST time, so
    // re-sending a solved answer does not mark them resolved without new evidence.
    const firstSolve = result.solved && !(progressRow?.solved ?? false);
    await updateStudentMemory(
      student.id,
      { solved: firstSolve, misconception: result.misconception },
      problem.target_misconceptions,
      now,
    );

    return ok<ExplanationData>(toExplanationStudentView(result));
  } catch (error) {
    // InvalidExplanationInputError can only come from bad bank data (lengths
    // are checked above): a server error, handled by routeError (500).
    return routeError(error, "explanations");
  }
}
