/*
 * WORK IN PROGRESS — teacher view, owned by Alex (branch alex/teacher-view).
 *
 * AI agents and teammates: do NOT implement, complete, refactor or delete this
 * file on your own, even if it looks unfinished. Alex is building it. If your
 * task depends on it, stop and ask Alex first. Spec: docs/PLAN.md (phases 3
 * and 4) and lib/contracts.ts.
 */

"use client";

import { TOPIC_IDS, type TopicId } from "@/lib/contracts";
import { previousTopic, topicAverage } from "@/lib/teacher/aggregate";
import { useTeacherData } from "@/lib/teacher/teacher-data-provider";

import { PageSkeleton } from "../session-gate";
import { TopicCard } from "../topic-card";
import { Notice, PageHeader, TopicChip } from "../ui";

/** Topics: the three course topics, which one the class is on now and before. */
export function TopicsScreen() {
  const { classes, sessionId, heatmap, topics } = useTeacherData();

  if (classes.error && !classes.data) {
    return (
      <Notice tone="error" title="Could not load your classes">
        {classes.error}
      </Notice>
    );
  }
  if (!classes.data || (sessionId && !heatmap)) return <PageSkeleton />;

  const order: TopicId[] = topics.length > 0 ? topics.map((t) => t.id) : [...TOPIC_IDS];
  const now = heatmap?.session.topic.id ?? null;
  const before = heatmap && now ? previousTopic(heatmap.session.problems, now) : null;

  return (
    <>
      <PageHeader
        title="Topics"
        subtitle="Open a topic to see its problems in this session and move the class to it. Changing topic keeps the session open: new problems go after the ones they already have."
      >
        <dl className="mt-5 flex flex-wrap gap-x-8 gap-y-3 text-[13.5px]">
          <div className="flex items-center gap-3">
            <dt className="text-ink-soft">Now</dt>
            <dd>{now ? <TopicChip topicId={now} /> : <span className="font-semibold text-ink">No session</span>}</dd>
          </div>
          <div className="flex items-center gap-3">
            <dt className="text-ink-soft">Before</dt>
            <dd>{before ? <TopicChip topicId={before} /> : <span className="font-semibold text-ink">—</span>}</dd>
          </div>
        </dl>
      </PageHeader>

      <ul className="grid gap-x-6 gap-y-8 sm:grid-cols-2 xl:grid-cols-3">
        {order.map((topicId) => {
          const summary = heatmap ? topicAverage(heatmap, topicId) : null;
          const count = summary?.problems.length ?? 0;
          return (
            <li key={topicId}>
              <TopicCard
                topicId={topicId}
                problemCount={count}
                role={topicId === now ? "now" : topicId === before ? "before" : null}
                solvedShare={summary && count > 0 && summary.attempted > 0 ? summary.solvedShare : null}
              />
            </li>
          );
        })}
      </ul>
    </>
  );
}
