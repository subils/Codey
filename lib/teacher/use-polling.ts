/*
 * WORK IN PROGRESS — teacher view, owned by Alex (branch alex/teacher-view).
 *
 * AI agents and teammates: do NOT implement, complete, refactor or delete this
 * file on your own, even if it looks unfinished. Alex is building it. If your
 * task depends on it, stop and ask Alex first. Spec: docs/PLAN.md (phases 3
 * and 4) and lib/contracts.ts.
 */

"use client";

import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";

import { errorMessage, isAbort } from "@/lib/teacher/api-client";

export type PollingState<T> = {
  /** Last good snapshot for the current key (kept when a later poll fails). */
  data: T | null;
  /** Message of the last failed poll, cleared by the next good one. */
  error: string | null;
  /** When `data` arrived (ms since epoch). */
  updatedAt: number | null;
  /** Fetches now, without waiting for the next tick. */
  refresh: () => void;
};

type Snapshot<T> = { key: string; data: T | null; error: string | null; updatedAt: number | null };

/**
 * Polls `fetcher` every `intervalMs` while `key` is not null (AGENTS.md
 * rule 10: polling, no Realtime). One request at a time with an
 * AbortController; keeps the last data when a poll fails; pauses while the
 * tab is hidden and fetches at once when it comes back; cleans up on unmount
 * or when the key changes (data of another key is never returned).
 */
export function usePolling<T>(
  key: string | null,
  fetcher: (key: string, signal: AbortSignal) => Promise<T>,
  intervalMs: number,
): PollingState<T> {
  const [snapshot, setSnapshot] = useState<Snapshot<T> | null>(null);
  const tickRef = useRef<() => void>(() => {});

  const load = useEffectEvent((currentKey: string, signal: AbortSignal) => fetcher(currentKey, signal));

  useEffect(() => {
    if (key === null) return;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let controller: AbortController | null = null;
    let disposed = false;

    const schedule = () => {
      if (timer !== null) clearTimeout(timer);
      timer = disposed || document.hidden ? null : setTimeout(tick, intervalMs);
    };

    async function tick() {
      if (timer !== null) clearTimeout(timer);
      timer = null;
      controller?.abort();
      const own = new AbortController();
      controller = own;
      try {
        const data = await load(key!, own.signal);
        if (disposed || own.signal.aborted) return;
        setSnapshot({ key: key!, data, error: null, updatedAt: Date.now() });
      } catch (error) {
        if (disposed || isAbort(error) || own.signal.aborted) return;
        setSnapshot((prev) => ({
          key: key!,
          data: prev?.key === key ? prev.data : null,
          updatedAt: prev?.key === key ? prev.updatedAt : null,
          error: errorMessage(error),
        }));
      }
      if (controller === own) schedule();
    }

    const onVisibility = () => {
      if (document.hidden) {
        if (timer !== null) clearTimeout(timer);
        timer = null;
        controller?.abort();
      } else {
        void tick();
      }
    };

    tickRef.current = () => void tick();
    document.addEventListener("visibilitychange", onVisibility);
    void tick();

    return () => {
      disposed = true;
      if (timer !== null) clearTimeout(timer);
      controller?.abort();
      document.removeEventListener("visibilitychange", onVisibility);
      tickRef.current = () => {};
    };
  }, [key, intervalMs]);

  const refresh = useCallback(() => tickRef.current(), []);
  const current = key !== null && snapshot?.key === key ? snapshot : null;

  return {
    data: current?.data ?? null,
    error: current?.error ?? null,
    updatedAt: current?.updatedAt ?? null,
    refresh,
  };
}
