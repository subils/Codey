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
      // AI routes use `maxDuration = 60`; leave margin for the DB work.
      timeout: 50_000,
      maxRetries: 1,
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
  const { schemaName = "result", reasoningEffort = "low" } = options;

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
    });
  } catch (error) {
    throw toAIServiceError(error);
  }

  const message = completion.choices[0]?.message;
  if (message?.refusal) {
    console.error("[openai] model refusal:", message.refusal);
    throw new AIServiceError("La IA no ha podido completar la petición.");
  }
  if (message?.parsed == null) {
    console.error(
      "[openai] empty parsed output, finish_reason:",
      completion.choices[0]?.finish_reason,
    );
    throw new AIServiceError("La IA ha devuelto una respuesta vacía.");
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
    return new AIServiceError("El servicio de IA está saturado. Prueba de nuevo en unos segundos.", 503, { cause: error });
  }
  if (error instanceof OpenAI.APIConnectionTimeoutError) {
    return new AIServiceError("La IA ha tardado demasiado en responder. Prueba de nuevo.", 504, { cause: error });
  }
  if (error instanceof OpenAI.APIConnectionError) {
    return new AIServiceError("No se ha podido contactar con el servicio de IA.", 503, { cause: error });
  }
  if (error instanceof OpenAI.AuthenticationError || error instanceof OpenAI.PermissionDeniedError) {
    return new AIServiceError("El servicio de IA no está bien configurado.", 500, { cause: error });
  }
  return new AIServiceError("Error al generar la respuesta con IA.", 502, { cause: error });
}
