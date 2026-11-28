/*
 * WORK IN PROGRESS — teacher view, owned by Alex (branch alex/teacher-view).
 *
 * AI agents and teammates: do NOT implement, complete, refactor or delete this
 * file on your own, even if it looks unfinished. Alex is building it. If your
 * task depends on it, stop and ask Alex first. Spec: docs/PLAN.md (phases 3
 * and 4) and lib/contracts.ts.
 */

"use client";

import { useEffect, useState } from "react";

import { useTeacherData } from "@/lib/teacher/teacher-data-provider";

const SECOND = 1000;

/** Seconds since `since`, updated once a second. */
function useSecondsSince(since: number | null): number | null {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (since === null) return;
    const id = setInterval(() => setNow(Date.now()), SECOND);
    return () => clearInterval(id);
  }, [since]);
  return since === null ? null : Math.max(0, Math.round((now - since) / SECOND));
}

/**
 * Live dot + age of the last snapshot. When a poll fails it keeps the last
 * data on screen and says so quietly instead of blanking the dashboard.
 */
export function LiveStatus() {
  const { sessionId, updatedAt, heatmapError, refresh } = useTeacherData();
  const seconds = useSecondsSince(updatedAt);

  if (!sessionId) {
    return (
      <p className="flex items-center gap-2 px-2 text-[12.5px] text-ink-soft">
        <span aria-hidden="true" className="size-[7px] rounded-full bg-line" />
        No live session
      </p>
    );
  }

  if (heatmapError) {
    return (
      <div role="status" className="rounded-[12px] bg-surface-sunk px-3 py-2 text-[12px] leading-[1.45] text-ink-soft">
        <p className="font-semibold text-ink">Connection lost</p>
        <p>{updatedAt ? "Showing the last data we got." : heatmapError}</p>
        <button type="button" onClick={refresh} className="mt-1 font-semibold text-ink underline underline-offset-2">
          Try again
        </button>
      </div>
    );
  }

  return (
    <p role="status" aria-live="off" className="flex items-center gap-2 px-2 text-[12.5px] text-ink-soft">
      <span aria-hidden="true" className="relative grid size-[8px] place-items-center">
        <span className="absolute inset-0 animate-ping rounded-full bg-ink/40 motion-reduce:hidden" />
        <span className="relative size-[8px] rounded-full bg-ink" />
      </span>
      Live
      <span className="text-ink-faint">·</span>
      <span className="tabular-nums">{seconds === null ? "connecting…" : seconds < 2 ? "just now" : `${seconds} s ago`}</span>
    </p>
  );
}
