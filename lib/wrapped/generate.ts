import "server-only";

import { WrappedCopyOutput } from "@/lib/contracts";
import { AIServiceError, generateStructured } from "@/lib/openai";
import { buildCopyPrompt, checkCopy, templateCopy, type CopyContext, type WrappedCopy } from "@/lib/wrapped/copy";

/** Titles for a whole class take longer than a hint: give the call more time. */
const TIMEOUT_MS = 40_000;

/**
 * Every text of the Wrapped in ONE AI call (titles, quips, blooper comments).
 * Each field passes the checks of lib/wrapped/copy.ts or falls back to its
 * template. If the AI is unavailable, the whole copy is Codey's templates,
 * marked as such (`source: "template"`), never passed off as AI.
 */
export async function generateWrappedCopy(ctx: CopyContext): Promise<WrappedCopy> {
  const { system, user } = buildCopyPrompt(ctx);
  try {
    const output = await generateStructured(WrappedCopyOutput, system, user, {
      schemaName: "wrapped_copy",
      timeoutMs: TIMEOUT_MS,
    });
    return checkCopy(output, ctx);
  } catch (error) {
    if (!(error instanceof AIServiceError)) throw error;
    console.error("[wrapped] AI copy failed, using templates:", error.publicMessage);
    return templateCopy(ctx);
  }
}
