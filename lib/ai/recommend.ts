import "server-only";

import {
  buildRecommendationPrompt,
  buildRecommendationSchema,
  InvalidRecommendationError,
  parseRecommendation,
  type RecommendationInput,
} from "@/lib/ai/recommendation";
import type { RecommendationPayload } from "@/lib/contracts";
import { AIServiceError, generateStructured } from "@/lib/openai";

const MAX_ATTEMPTS = 2;

/**
 * The AI reads the class (heatmap + memory) and proposes what to reinforce,
 * which exercises to set and which topic could come next, with reasons
 * (POST /api/sessions/[id]/recommendations). Retries once with the rejection
 * reason; then fails with a user-safe error. No fixed fallback (rule 7).
 *
 * The route builds the input (the same HeatmapData as the heatmap route, the
 * whole bank and catalog), calls this and stores the result in
 * `recommendations.payload`. The teacher's choice (`chosen_topic_id`) is a
 * separate PATCH: the AI never decides.
 */
export async function recommend(input: RecommendationInput): Promise<RecommendationPayload> {
  if (input.problems.length === 0 || input.misconceptions.length === 0) {
    // Seed data is missing: not an AI failure, but reported the same safe way.
    console.error("[recommend] empty bank or catalog");
    throw new AIServiceError("The problem bank is not loaded.", 500);
  }

  const schema = buildRecommendationSchema(input);
  let lastError: InvalidRecommendationError | null = null;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const { system, user } = buildRecommendationPrompt(input, lastError?.message ?? null);
    const output = await generateStructured(schema, system, user, {
      schemaName: "recommendation",
      // Bigger prompt (whole class + bank): ~10 s typical, 2 × 25 s fits 60 s.
      timeoutMs: 25_000,
    });
    try {
      return parseRecommendation(output, input);
    } catch (error) {
      if (!(error instanceof InvalidRecommendationError)) throw error;
      console.error(`[recommend] invalid output (attempt ${attempt}):`, error.message);
      lastError = error;
    }
  }

  throw new AIServiceError("The AI could not prepare a recommendation. Please try again.", 502, {
    cause: lastError,
  });
}
