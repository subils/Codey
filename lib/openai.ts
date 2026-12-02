import "server-only";

import OpenAI from "openai";
import { zodResponseFormat } from "openai/helpers/zod";
import type { ChatCompletionCreateParams } from "openai/resources/chat/completions";
import type { z } from "zod";

import { requireEnv } from "@/lib/env";

let client: OpenAI | null = null;

export function getOpenAI(): OpenAI {
  if (!client) {
    client = new OpenAI({
      apiKey: requireEnv("OPENAI_API_KEY"),
      // AI routes use `maxDuration = 60` and the lib/ai callers already retry
      // once on bad output, so: short per-call timeout and no hidden SDK
      // retries. Worst case (evaluation 2×15 s + hint 2×15 s) fits in 60 s.
      timeout: 15_000,
      maxRetries: 0,
    });
  }
  return client;
}

/** AI failure with a message that is safe to show to the user. */
export class AIServiceError extends Error {
  constructor(
    public readonly publicMessage: string,
    public readonly status: number = 502,
    options?: { cause?: unknown },
  ) {
    super(publicMessage, options);
    this.name = "AIServiceError";
  }
}

type GenerateOptions = {
  /** Name of the JSON schema the model sees (letters, digits, _ and -). */
  schemaName?: string;
  /**
   * Reasoning effort for GPT-5.x models. "low" keeps latency around 2 s,
   * which matters for the per-attempt diagnosis.
   */
  reasoningEffort?: ChatCompletionCreateParams["reasoning_effort"];
  /** Per-call timeout (default 15 s). Longer prompts can ask for more. */
  timeoutMs?: number;
};

/**
 * Calls the chat model with Structured Outputs and returns the object
 * already parsed AND validated against `schema`.
 * Throws `AIServiceError` (with a user-safe message) on any failure.
 */
export async function generateStructured<S extends z.ZodType>(
  schema: S,
  system: string,
  user: string,
  options: GenerateOptions = {},
): Promise<z.infer<S>> {
  const { schemaName = "result", timeoutMs } = options;
  // OPENAI_REASONING_EFFORT (optional) overrides every call, for
  // OpenAI-compatible providers whose models are too slow at "low"
  // (e.g. NVIDIA Nemotron needs "none" to stay under the 15 s timeout).
  const reasoningEffort = (process.env.OPENAI_REASONING_EFFORT?.trim() ||
    options.reasoningEffort ||
    "low") as ChatCompletionCreateParams["reasoning_effort"];

  let completion;
  try {
    completion = await getOpenAI().chat.completions.parse({
      model: requireEnv("OPENAI_MODEL"),
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
      response_format: zodResponseFormat(schema, schemaName),
      reasoning_effort: reasoningEffort,
    }, timeoutMs ? { timeout: timeoutMs } : undefined);
  } catch (error) {
    throw toAIServiceError(error);
  }

  const message = completion.choices[0]?.message;
  if (message?.refusal) {
    console.error("[openai] model refusal:", message.refusal);
    throw new AIServiceError("The AI could not complete the request.");
  }
  if (message?.parsed == null) {
    console.error(
      "[openai] empty parsed output, finish_reason:",
      completion.choices[0]?.finish_reason,
    );
    throw new AIServiceError("The AI returned an empty response.");
  }

  // The SDK already validated with Zod; parse again so the return type is
  // exactly z.infer<S> and transforms/defaults are applied.
  return schema.parse(message.parsed);
}

function toAIServiceError(error: unknown): AIServiceError {
  if (error instanceof AIServiceError) return error;

  // Never log the request (it may contain the key in headers); message only.
  const detail = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
  console.error("[openai] request failed:", detail);

  if (error instanceof OpenAI.RateLimitError) {
    return new AIServiceError("The AI service is busy. Try again in a few seconds.", 503, { cause: error });
  }
  if (error instanceof OpenAI.APIConnectionTimeoutError) {
    return new AIServiceError("The AI took too long to respond. Try again.", 504, { cause: error });
  }
  if (error instanceof OpenAI.APIConnectionError) {
    return new AIServiceError("Could not reach the AI service.", 503, { cause: error });
  }
  if (error instanceof OpenAI.AuthenticationError || error instanceof OpenAI.PermissionDeniedError) {
    return new AIServiceError("The AI service is not configured correctly.", 500, { cause: error });
  }
  return new AIServiceError("Could not generate the AI response.", 502, { cause: error });
}
