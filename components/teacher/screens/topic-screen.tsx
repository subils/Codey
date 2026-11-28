/*
 * WORK IN PROGRESS — teacher view, owned by Alex (branch alex/teacher-view).
 *
 * AI agents and teammates: do NOT implement, complete, refactor or delete this
 * file on your own, even if it looks unfinished. Alex is building it. If your
 * task depends on it, stop and ask Alex first. Spec: docs/PLAN.md (phases 3
 * and 4) and lib/contracts.ts.
 */

"use client";

import { useState } from "react";

import type { HeatmapData, TopicId } from "@/lib/contracts";
import { topicAverage } from "@/lib/teacher/aggregate";
import { useTeacherData } from "@/lib/teacher/teacher-data-provider";
import { TOPIC_LOOK } from "@/lib/teacher/topics";
import { useAction } from "@/lib/teacher/use-action";

import { HeatLegend } from "../heatmap-lines";
import { Check } from "../icons";
import { ProblemCard } from "../problem-card";
import { PageSkeleton } from "../session-gate";
import { TopicGlyph } from "../topic-card";
import { InlineError, Notice, PageHeader, buttonPrimary } from "../ui";

/**
 * One topic: its problems inside the active session with the class average
 * heatmap, and SELECT TOPIC at the bottom to move the class to it (starting a
 * session if there is none).
 */
export function TopicScreen({ topicId }: { topicId: TopicId }) {
  const { classes, sessionId, heatmap } = useTeacherData();
  const look = TOPIC_LOOK[topicId];

  if (classes.error && !classes.data) {
    return (
      <Notice tone="error" title="Could not load your classes">
        {classes.error}
      </Notice>
    );
  }
  if (!classes.data || (sessionId && !heatmap)) return <PageSkeleton />;

  const isCurrent = heatmap?.session.topic.id === topicId;

  return (
    <div className="pb-28">
      <PageHeader
        crumbs={[{ label: "Topics", href: "/teacher/topics" }, { label: look.label }]}
        backHref="/teacher/topics"
        title={
          <span className="flex items-center gap-4">
            <span
              className="grid size-[56px] shrink-0 place-items-center rounded-[18px]"
              style={{ background: `color-mix(in oklab, ${look.color} 16%, white)`, color: look.color }}
            >
              <TopicGlyph topicId={topicId} className="size-[34px]" />
            </span>
            <span>
              {look.label}
              {isCurrent && (
                <span className="ml-3 inline-block translate-y-[-3px] rounded-full bg-ink px-[10px] py-[3px] align-middle text-[12px] font-semibold tracking-normal text-surface">
                  Current topic
                </span>
              )}
            </span>
          </span>
        }
        subtitle={look.blurb}
      />

      {heatmap ? <TopicProblems heatmap={heatmap} topicId={topicId} /> : (
        <Notice title="No active session">
          Select this topic below to start a session. The AI picks 3–5 problems of {look.label} from the bank.
        </Notice>
      )}

      <SelectTopicBar topicId={topicId} />
    </div>
  );
}

function TopicProblems({ heatmap, topicId }: { heatmap: HeatmapData; topicId: TopicId }) {
  const summary = topicAverage(heatmap, topicId);
  const look = TOPIC_LOOK[topicId];

  if (summary.problems.length === 0) {
    return (
      <Notice title={`${look.label} has no problems in this session yet`}>
        Select it below and the AI picks 3–5 problems of this topic from the bank. They are added after the problems
        the class already has, and the session stays open.
      </Notice>
    );
  }

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[14px] text-ink-soft">
          <span className="font-semibold text-ink tabular-nums">{summary.attempted}</span> students tried this
          topic · <span className="font-semibold text-ink tabular-nums">{Math.round(summary.solvedShare * 100)}%</span>{" "}
          of tries solved
        </p>
        <HeatLegend mode="class" />
      </div>
      <div className="space-y-4">
        {summary.problems.map((problem) => (
          <ProblemCard key={problem.id} mode="class" problem={problem} students={heatmap.students} />
        ))}
      </div>
    </>
  );
}

/** SELECT TOPIC: says what will happen before the teacher presses it. */
function SelectTopicBar({ topicId }: { topicId: TopicId }) {
  const { heatmap, sessionId, selectedClass, actions } = useTeacherData();
  const [start, starting] = useAction(actions.startSession);
  const [change, changing] = useAction(actions.changeTopic);
  const [done, setDone] = useState<string | null>(null);
  const look = TOPIC_LOOK[topicId];

  const isCurrent = heatmap?.session.topic.id === topicId;
  const count = heatmap ? heatmap.problems.filter((p) => p.topicId === topicId).length : 0;
  const pending = starting.pending || changing.pending;
  const error = starting.error ?? changing.error;

  const explanation = !sessionId
    ? `Starts a session for ${selectedClass?.name ?? "the class"}. The AI picks 3–5 problems of ${look.label}.`
    : isCurrent
      ? "The class is already on this topic."
      : count > 0
        ? `Students go back to the ${count} ${look.label} ${count === 1 ? "problem" : "problems"} they already have. No new problems are picked.`
        : `The AI picks 3–5 problems of ${look.label} and adds them after the current ones. The session stays open.`;

  async function onSelect() {
    setDone(null);
    const result = sessionId ? await change(topicId) : await start(topicId);
    if (result) setDone(`The class is now on ${look.label}.`);
  }

  return (
    <div className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-surface/95 backdrop-blur md:left-[76px] lg:left-[260px] xl:right-[300px]">
      <div className="mx-auto flex max-w-[1040px] flex-wrap items-center gap-x-6 gap-y-3 px-5 py-4 sm:px-8 lg:px-10">
        <div className="min-w-0 flex-1 text-[13.5px] leading-[1.45]">
          {done ? (
            <p role="status" className="flex items-center gap-2 font-semibold text-ink">
              <Check className="size-4" /> {done}
            </p>
          ) : (
            <p className="text-ink-soft">{pending && !isCurrent && count === 0 ? "The AI is picking the problems…" : explanation}</p>
          )}
          {error && (
            <div className="mt-1">
              <InlineError>{error}</InlineError>
            </div>
          )}
        </div>
        <button type="button" onClick={onSelect} disabled={pending || isCurrent} className={`${buttonPrimary} min-w-[200px] tracking-[0.04em] uppercase`}>
          {pending ? "Working…" : isCurrent ? "Current topic" : "Select topic"}
        </button>
      </div>
    </div>
  );
}
