import "server-only";

import {
  buildBlocksPrompt,
  buildBlocksSchema,
  emptyProgramResult,
  evaluatedLines,
  exactMatchResult,
  IncompleteEvaluationError,
  isSolvedContradiction,
  parseBlocksOutput,
  type BlocksEvaluationInput,
  type BlocksLineResult,
} from "@/lib/ai/blocks-evaluation";
import { isExactMatch } from "@/lib/ai/normalize";
import { AIServiceError, generateStructured } from "@/lib/openai";

export type BlocksEvaluation = BlocksLineResult & {
  /** `exact`: deterministic, no AI call. `ai`: judged by the model. */
  source: "exact" | "ai";
};

/**
 * Evaluates a blocks program against the bank solution.
 *
 * 1. Empty program or exact match (after normalization) → deterministic
 *    result, no AI call.
 * 2. Otherwise the model judges it with Structured Outputs, and the output is
 *    validated (every line covered, misconception from the catalog).
 *
 * The evaluation cache, the wrong-block streak, hints and DB writes belong
 * to the route (`POST /api/evaluations`):
 * - cache key: `evaluationCacheKey(evaluatedLines(...))`; reuse a cached
 *   result only if `fitsLines` (otherwise treat it as a miss);
 * - response to the student: ONLY `toStudentView(...)`, never the whole
 *   result (`reasoning` and `solutionLines` are for the teacher).
 *
 * Throws `AIServiceError` with a user-safe message on any AI failure.
 */
export async function evaluateBlocks(input: BlocksEvaluationInput): Promise<BlocksEvaluation> {
  const lines = evaluatedLines(input.studentLines);
  const solutionCount = input.solutionLines.length;

  if (lines.length === 0) {
    return { ...emptyProgramResult(solutionCount), source: "exact" };
  }

  if (isExactMatch(lines.map((line) => line.text), input.solutionLines)) {
    return { ...exactMatchResult(solutionCount, lines.length), source: "exact" };
  }

  const schema = buildBlocksSchema(input.misconceptions.map((m) => m.code));
  const { system, user } = buildBlocksPrompt(input, lines);

  // One retry when the output is incomplete or contradictory (all green but
  // not solved). API errors are not retried here: the SDK already does.
  let lastError: IncompleteEvaluationError | null = null;
  let contradiction: BlocksLineResult | null = null;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const output = await generateStructured(schema, system, user, {
      schemaName: "blocks_evaluation",
    });

    let result: BlocksLineResult;
    try {
      result = parseBlocksOutput(output, solutionCount, lines.length);
    } catch (error) {
      if (!(error instanceof IncompleteEvaluationError)) throw error;
      console.error(`[evaluate-blocks] incomplete AI output (attempt ${attempt}):`, error.message);
      lastError = error;
      continue;
    }

    if (!isSolvedContradiction(result)) return { ...result, source: "ai" };
    console.error(`[evaluate-blocks] solved contradiction (attempt ${attempt})`);
    contradiction = result;
  }

  // Still contradictory after retrying: return it as not solved (never force
  // a program to solved). Better than an error: the next block re-evaluates.
  if (contradiction) return { ...contradiction, source: "ai" };

  throw new AIServiceError("La IA ha devuelto una evaluación incompleta. Prueba de nuevo.", 502, {
    cause: lastError,
  });
}

const MAX_ATTEMPTS = 2;
