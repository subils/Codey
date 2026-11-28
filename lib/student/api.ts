import type { ApiResponse } from "@/lib/api-response";
import {
  API,
  type EvaluationData,
  type EvaluationInput,
  type ExplanationData,
  type ExplanationInput,
  type JoinData,
  type JoinInput,
  type StudentSessionData,
  type WrappedData,
} from "@/lib/contracts";

/*
 * Browser-side calls of the student screen. Every call goes to our Route
 * Handlers (never to Supabase) with `cache: "no-store"` and returns a typed
 * result instead of throwing, so each screen can render its own error state.
 *
 * If POST /api/evaluations or POST /api/explanations does not answer in the
 * API format (e.g. a local server without the database), development falls
 * back to the "(sample)" fixtures,
 * flagged with `sample: true` so the UI labels them. Production never shows
 * sample feedback (AGENTS.md rule 7).
 */

export type FailureKind = "offline" | "missing" | "http";

export type CallResult<T> =
  | { ok: true; data: T; sample: boolean }
  | { ok: false; kind: FailureKind; status: number; error: string };

const OFFLINE_MESSAGE = "You're offline. Check the Wi-Fi and try again.";
const MISSING_MESSAGE = "This part of Codey isn't ready yet. Tell your teacher.";
const GENERIC_MESSAGE = "Something went wrong. Try again in a moment.";

async function call<T>(url: string, init?: RequestInit): Promise<CallResult<T>> {
  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      cache: "no-store",
      headers: init?.body ? { "Content-Type": "application/json" } : undefined,
    });
  } catch {
    return { ok: false, kind: "offline", status: 0, error: OFFLINE_MESSAGE };
  }

  let body: ApiResponse<T> | null = null;
  try {
    body = (await response.json()) as ApiResponse<T>;
  } catch {
    body = null;
  }

  // Not one of our JSON envelopes: the route does not exist (yet).
  if (!body || typeof body !== "object" || !("success" in body)) {
    const missing = response.status === 404 || response.status === 405;
    return {
      ok: false,
      kind: missing ? "missing" : "http",
      status: response.status,
      error: missing ? MISSING_MESSAGE : GENERIC_MESSAGE,
    };
  }
  if (!body.success) return { ok: false, kind: "http", status: response.status, error: body.error };
  return { ok: true, data: body.data, sample: false };
}

const post = (body: unknown): RequestInit => ({ method: "POST", body: JSON.stringify(body) });

export function joinClass(input: JoinInput) {
  return call<JoinData>(API.join, post(input));
}

export function getStudentSession() {
  return call<StudentSessionData>(API.studentSession);
}

/** The class Wrapped the teacher is showing (never triggers the AI). */
export function getWrapped(sessionId: string) {
  return call<WrappedData>(API.wrapped(sessionId));
}

const isDev = process.env.NODE_ENV === "development";

export async function evaluateBlocks(input: EvaluationInput, opts: { preview: boolean }) {
  if (opts.preview && isDev) return (await import("./preview")).sampleEvaluation(input);
  const result = await call<EvaluationData>(API.evaluations, post(input));
  if (!result.ok && result.kind === "missing" && isDev) {
    return (await import("./preview")).sampleEvaluation(input);
  }
  return result;
}

export async function explainCode(input: ExplanationInput, opts: { preview: boolean }) {
  if (opts.preview && isDev) return (await import("./preview")).sampleExplanation(input);
  const result = await call<ExplanationData>(API.explanations, post(input));
  if (!result.ok && result.kind === "missing" && isDev) {
    return (await import("./preview")).sampleExplanation(input);
  }
  return result;
}
