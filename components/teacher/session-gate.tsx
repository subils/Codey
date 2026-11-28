/*
 * WORK IN PROGRESS — teacher view, owned by Alex (branch alex/teacher-view).
 *
 * AI agents and teammates: do NOT implement, complete, refactor or delete this
 * file on your own, even if it looks unfinished. Alex is building it. If your
 * task depends on it, stop and ask Alex first. Spec: docs/PLAN.md (phases 3
 * and 4) and lib/contracts.ts.
 */

"use client";

import Link from "next/link";
import type { ReactNode } from "react";

import type { HeatmapData } from "@/lib/contracts";
import { useTeacherData } from "@/lib/teacher/teacher-data-provider";

import { ArrowRight } from "./icons";
import { Notice, Skeleton, buttonSecondary } from "./ui";

/**
 * Shared states of every screen that reads the live session: loading, no
 * class, no active session, first poll failed. Renders `children` with the
 * snapshot once there is one (later failures keep the last snapshot).
 */
export function SessionGate({ children }: { children: (heatmap: HeatmapData) => ReactNode }) {
  const { classes, selectedClass, sessionId, heatmap, heatmapError, refresh } = useTeacherData();

  if (classes.error && !classes.data) {
    return (
      <Notice tone="error" title="Could not load your classes">
        {classes.error}
      </Notice>
    );
  }
  if (!classes.data) return <PageSkeleton />;
  if (!selectedClass) {
    return <Notice title="No classes yet">Create a class to start a session.</Notice>;
  }
  if (!sessionId) {
    return (
      <Notice
        title="No active session"
        action={
          <Link href="/teacher/topics" className={buttonSecondary}>
            Choose a topic <ArrowRight className="size-4" />
          </Link>
        }
      >
        Pick a topic to start a session for {selectedClass.name}. Its problems and the live heatmap appear here.
      </Notice>
    );
  }
  if (!heatmap) {
    if (heatmapError) {
      return (
        <Notice
          tone="error"
          title="Could not load the session"
          action={
            <button type="button" onClick={refresh} className={buttonSecondary}>
              Try again
            </button>
          }
        >
          {heatmapError}
        </Notice>
      );
    }
    return <PageSkeleton />;
  }
  return <>{children(heatmap)}</>;
}

export function PageSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading" className="space-y-4">
      <Skeleton className="h-9 w-60" />
      <Skeleton className="h-5 w-96 max-w-full" />
      <Skeleton className="mt-6 h-[320px]" />
    </div>
  );
}
