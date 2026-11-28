import "server-only";

import { fail } from "@/lib/api-response";
import { MissingEnvError } from "@/lib/env";
import { AIServiceError } from "@/lib/openai";

/**
 * Last-resort handler for Route Handlers: logs the details on the server and
 * returns a clear, detail-free message to the client.
 *   try { ... } catch (error) { return routeError(error, "join"); }
 */
export function routeError(error: unknown, route: string) {
  if (error instanceof AIServiceError) {
    return fail(error.publicMessage, error.status);
  }
  if (error instanceof MissingEnvError) {
    console.error(`[${route}]`, error.message);
    return fail("Server configuration is missing.", 500);
  }
  console.error(`[${route}] unexpected error:`, error);
  return fail("Something went wrong. Try again in a moment.", 500);
}

/** Parses a JSON body; returns null if it is not valid JSON. */
export async function readJson(request: Request): Promise<unknown | null> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

/** First Zod issue as a user-facing message. */
export function firstIssue(error: { issues: { message: string }[] }): string {
  return error.issues[0]?.message ?? "Invalid data.";
}
