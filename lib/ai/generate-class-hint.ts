import "server-only";

import { buildClassHintPrompt, checkClassHint, type ClassHintInput, type ClassHintRetry } from "@/lib/ai/class-hint";
import { ClassHintDraftOutput } from "@/lib/contracts";
import { generateStructured } from "@/lib/openai";

const MAX_ATTEMPTS = 2;

/**
 * Drafts a class-wide hint. A draft that leaks the answer (or is empty or too
 * long) is regenerated once; if the second one fails too, there is no draft
 * (`null`) and the teacher writes their own. Throws `AIServiceError` if the
 * AI service fails.
 */
export async function generateClassHintDraft(input: ClassHintInput): Promise<string | null> {
  let retry: ClassHintRetry | null = null;
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const { system, user } = buildClassHintPrompt(input, retry);
    const output = await generateStructured(ClassHintDraftOutput, system, user, { schemaName: "class_hint" });
    const check = checkClassHint(output, input);
    if (check.ok) return check.text;
    console.error(`[class-hint] draft discarded (${check.reason}, attempt ${attempt})`);
    retry = check.reason;
  }
  return null;
}
