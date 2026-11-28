import "server-only";

import {
  buildHintPrompt,
  checkHint,
  HintSchema,
  type Hint,
  type HintInput,
  type RetryReason,
} from "@/lib/ai/hint";
import { generateStructured } from "@/lib/openai";

const MAX_ATTEMPTS = 2;

/**
 * Generates a hint for a student who placed 3 incorrect blocks in a row.
 *
 * Every hint goes through the anti-solution guard. If it leaks (or is empty
 * or too long) it is regenerated once; if the second one fails too, there is
 * no hint (`null`): no hint is better than the solution, and nothing is
 * invented (docs/PLAN.md, risks table).
 *
 * The streak counter, storing the hint (`hints`) and `hints_shown` belong to
 * the route. Throws `AIServiceError` if the AI service fails.
 */
export async function generateHint(input: HintInput): Promise<Hint | null> {
  let retry: RetryReason | null = null;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const { system, user } = buildHintPrompt(input, retry);
    const output = await generateStructured(HintSchema, system, user, { schemaName: "hint" });

    const check = checkHint(output, input);
    if (check.ok) return check.hint;

    console.error(`[generate-hint] hint discarded (${check.reason}, attempt ${attempt})`);
    retry = check.reason;
  }

  return null;
}
