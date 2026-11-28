import "server-only";

import {
  answeredIndexes,
  buildExplanationPrompt,
  buildExplanationSchema,
  checkExplanationInput,
  emptyExplanationResult,
  IncompleteExplanationError,
  neutralizeFeedback,
  parseExplanationOutput,
  type ExplanationEvaluationInput,
  type ExplanationResult,
  type ExplanationRetryReason,
  type ParsedExplanation,
} from "@/lib/ai/explanation-evaluation";
import { AIServiceError, generateStructured } from "@/lib/openai";

const MAX_ATTEMPTS = 2;

export type ExplanationEvaluation = ExplanationResult & {
  /** `empty`: every line blank, no AI call. `ai`: judged by the model. */
  source: "empty" | "ai";
};

/**
 * Rates the student's explanation of each code line (POST /api/explanations).
 *
 * 1. Every line blank → deterministic result, no AI call.
 * 2. Otherwise the model rates the answered lines; blank lines are "wrong"
 *    with fixed feedback.
 * 3. Incomplete output or feedback that repeats the reference explanation →
 *    one retry with the reason. If the feedback still gives the answer away,
 *    only those feedback texts are replaced with a neutral one (the AI's
 *    ratings are kept). If the output is still incomplete → AIServiceError.
 *
 * The route validates the request (ExplanationInput), loads `code_lines`,
 * `reference_explanations` and the topic catalog, calls this, stores
 * `explanationHeatStatuses(...)` in `line_results` and the misconception in
 * the memory, and answers ONLY `toExplanationStudentView(...)`.
 * Throws `InvalidExplanationInputError` if the number of explanations does not
 * match the code lines (the route answers 400).
 */
export async function evaluateExplanations(
  input: ExplanationEvaluationInput,
): Promise<ExplanationEvaluation> {
  checkExplanationInput(input);
  if (answeredIndexes(input.explanations).length === 0) {
    return { ...emptyExplanationResult(input.codeLines.length), source: "empty" };
  }

  const schema = buildExplanationSchema(input.misconceptions.map((m) => m.code));
  let retry: ExplanationRetryReason | null = null;
  let leaky: ParsedExplanation | null = null;
  let lastError: IncompleteExplanationError | null = null;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const { system, user } = buildExplanationPrompt(input, retry);
    const output = await generateStructured(schema, system, user, {
      schemaName: "explanation_evaluation",
    });
    let parsed: ParsedExplanation;
    try {
      parsed = parseExplanationOutput(output, input);
    } catch (error) {
      if (!(error instanceof IncompleteExplanationError)) throw error;
      console.error(`[evaluate-explanations] incomplete output (attempt ${attempt}):`, error.message);
      lastError = error;
      retry = { kind: "incomplete", detail: error.message };
      continue;
    }
    if (parsed.leakedIndexes.length === 0) return { ...parsed.result, source: "ai" };
    console.error(
      `[evaluate-explanations] feedback repeats the reference (attempt ${attempt}), lines:`,
      parsed.leakedIndexes.join(", "),
    );
    leaky = parsed;
    retry = { kind: "leak", detail: `lines ${parsed.leakedIndexes.join(", ")}` };
  }

  if (leaky) {
    return { ...neutralizeFeedback(leaky.result, leaky.leakedIndexes), source: "ai" };
  }
  throw new AIServiceError("The AI returned an incomplete evaluation. Please try again.", 502, {
    cause: lastError,
  });
}
