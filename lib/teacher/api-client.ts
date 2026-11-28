/*
 * WORK IN PROGRESS — teacher view, owned by Alex (branch alex/teacher-view).
 *
 * AI agents and teammates: do NOT implement, complete, refactor or delete this
 * file on your own, even if it looks unfinished. Alex is building it. If your
 * task depends on it, stop and ask Alex first. Spec: docs/PLAN.md (phases 3
 * and 4) and lib/contracts.ts.
 */

import type { ApiResponse } from "@/lib/api-response";

/** An API call that did not succeed, with the message the route chose for users. */
export class TeacherApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "TeacherApiError";
    this.status = status;
  }

  /** The route exists in the contract but is not built yet (or not deployed). */
  get notAvailable(): boolean {
    return this.status === 404 || this.status === 501;
  }
}

const NETWORK_ERROR = "Could not reach Codey. Check the connection and try again.";

/**
 * fetch + the { success, data, error } envelope. Never cached (AGENTS.md
 * rule 10). Throws TeacherApiError with a user-facing message.
 */
export async function apiRequest<T>(
  url: string,
  init: { method?: "GET" | "POST" | "PATCH"; body?: unknown; signal?: AbortSignal } = {},
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: init.method ?? "GET",
      cache: "no-store",
      signal: init.signal,
      headers: init.body === undefined ? undefined : { "Content-Type": "application/json" },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new TeacherApiError(NETWORK_ERROR, 0);
  }

  const payload = (await response.json().catch(() => null)) as ApiResponse<T> | null;
  // Aborted while reading the body: report it as an abort, not as a server error.
  if (init.signal?.aborted) throw new DOMException("The request was aborted.", "AbortError");
  if (payload?.success) return payload.data;
  const message = payload?.error ?? `The server answered with an error (${response.status}).`;
  throw new TeacherApiError(message, response.status);
}

/** User-facing text of anything a teacher action can throw. */
export function errorMessage(error: unknown): string {
  if (error instanceof TeacherApiError) return error.message;
  return "Something went wrong. Try again in a moment.";
}

export function isAbort(error: unknown): boolean {
  return error instanceof DOMException && error.name === "AbortError";
}
