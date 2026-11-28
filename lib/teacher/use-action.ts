/*
 * WORK IN PROGRESS — teacher view, owned by Alex (branch alex/teacher-view).
 *
 * AI agents and teammates: do NOT implement, complete, refactor or delete this
 * file on your own, even if it looks unfinished. Alex is building it. If your
 * task depends on it, stop and ask Alex first. Spec: docs/PLAN.md (phases 3
 * and 4) and lib/contracts.ts.
 */

"use client";

import { useCallback, useState } from "react";

import { TeacherApiError, errorMessage } from "@/lib/teacher/api-client";

export type ActionState = {
  pending: boolean;
  /** User-facing message of the last failure, cleared when the action runs again. */
  error: string | null;
  /** The last failure was a route that does not exist yet (404 / 501). */
  notAvailable: boolean;
};

/**
 * Runs one teacher action at a time and keeps its pending and error state.
 * `run` resolves to the result, or to null when the action failed.
 */
export function useAction<A extends unknown[], R>(action: (...args: A) => Promise<R>) {
  const [state, setState] = useState<ActionState>({ pending: false, error: null, notAvailable: false });

  const run = useCallback(
    async (...args: A): Promise<R | null> => {
      setState({ pending: true, error: null, notAvailable: false });
      try {
        const result = await action(...args);
        setState({ pending: false, error: null, notAvailable: false });
        return result;
      } catch (error) {
        setState({
          pending: false,
          error: errorMessage(error),
          notAvailable: error instanceof TeacherApiError && error.notAvailable,
        });
        return null;
      }
    },
    [action],
  );

  const reset = useCallback(() => setState({ pending: false, error: null, notAvailable: false }), []);

  return [run, state, reset] as const;
}
