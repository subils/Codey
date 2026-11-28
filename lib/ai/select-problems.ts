import "server-only";

import {
  buildSelectionPrompt,
  buildSelectionSchema,
  InvalidSelectionError,
  parseSelection,
  type SelectionInput,
} from "@/lib/ai/problem-selection";
import type { ProblemPickOutput } from "@/lib/contracts";
import { AIServiceError, generateStructured } from "@/lib/openai";

const MAX_ATTEMPTS = 2;

/**
 * The AI picks 3–5 problems of the topic for a new session, with a reason
 * for the teacher (POST /api/sessions). Retries once if the choice is not
 * valid; then fails with a user-safe error. There is no hardcoded fallback
 * pick: it would pass a fixed list off as an AI choice (AGENTS.md rule 7).
 *
 * The route loads the bank and the class memory, calls this, and stores the
 * result in `session_problems` (position = order of the list). The route
 * must call this function, NOT `generateStructured(ProblemPickOutput, …)`
 * directly: the schema here limits ids to the topic's problems and
 * `parseSelection` validates them. With a bank of fewer than 3 problems the
 * result has fewer than 3 picks (ProblemPickOutput.min(3) would reject it);
 * the seed always has 6 per topic.
 */
export async function selectProblems(input: SelectionInput): Promise<ProblemPickOutput> {
  if (input.problems.length === 0) {
    throw new AIServiceError("This topic has no problems in the bank.", 409);
  }

  const schema = buildSelectionSchema(input.problems.map((p) => p.id));
  let lastError: InvalidSelectionError | null = null;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const { system, user } = buildSelectionPrompt(input, lastError?.message ?? null);
    const output = await generateStructured(schema, system, user, { schemaName: "problem_pick" });
    try {
      return parseSelection(output, input.problems);
    } catch (error) {
      if (!(error instanceof InvalidSelectionError)) throw error;
      console.error(`[select-problems] invalid pick (attempt ${attempt}):`, error.message);
      lastError = error;
    }
  }

  throw new AIServiceError("The AI could not choose the problems. Please try again.", 502, {
    cause: lastError,
  });
}
