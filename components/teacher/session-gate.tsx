/* Teacher view (owner: Alex). Spec: docs/PLAN.md (phases 3 and 4) and lib/contracts.ts. */

"use client";

import Link from "next/link";
import type { ReactNode } from "react";

import type { HeatmapData, StudentRef } from "@/lib/contracts";
import { useTeacherData } from "@/lib/teacher/teacher-data-provider";

import { ArrowRight } from "./icons";
import { StatusCharacter } from "./status-character";
import { Notice, Skeleton, buttonSecondary } from "./ui";

/**
 * Shared states of every screen that reads the live session: loading, no
 * class, no active session, first poll failed. Renders `children` with the
 * snapshot once there is one (later failures keep the last snapshot).
 */
export function SessionGate({ children }: { children: (heatmap: HeatmapData) => ReactNode }) {
  const { classes, selectedClass, sessionId, heatmap, heatmapError, waitingRoom, refresh } = useTeacherData();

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
      <div className="space-y-4">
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
        <WaitingRoom students={waitingRoom} joinCode={selectedClass.joinCode} />
      </div>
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
  return <div className="t-fade">{children(heatmap)}</div>;
}

/**
 * Who has joined the class while there is no session yet: students wait on
 * their screen until the teacher picks a topic. Refreshed with the polling.
 */
function WaitingRoom({ students, joinCode }: { students: StudentRef[] | null; joinCode: string }) {
  if (!students) return null;
  return (
    <section aria-labelledby="waiting-room-title" className="rounded-card border border-line bg-surface px-6 py-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="waiting-room-title" className="text-[15px] font-semibold text-ink">
          Waiting room <span className="text-ink-faint tabular-nums">{students.length}</span>
        </h2>
        <p className="text-[13px] text-ink-soft" aria-live="polite">
          {students.length === 0
            ? `Nobody yet. Students join with the code ${joinCode}.`
            : "They see \u201cWaiting for your teacher\u201d until you pick a topic."}
        </p>
      </div>
      {students.length > 0 && (
        <ul className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-2">
          {students.map((student) => (
            <li key={student.id} className="t-reveal flex items-center gap-3 rounded-[12px] bg-surface-sunk/60 px-3 py-2">
              <StatusCharacter state="not_started" size={28} />
              <span className="min-w-0 truncate text-[14px] font-medium text-ink">{student.name}</span>
              {student.isSimulated && <span className="ml-auto text-[12px] text-ink-faint">Sim</span>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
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
