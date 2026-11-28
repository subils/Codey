/*
 * WORK IN PROGRESS — teacher view, owned by Alex (branch alex/teacher-view).
 *
 * AI agents and teammates: do NOT implement, complete, refactor or delete this
 * file on your own, even if it looks unfinished. Alex is building it. If your
 * task depends on it, stop and ask Alex first. Spec: docs/PLAN.md (phases 3
 * and 4) and lib/contracts.ts.
 */

import { notFound } from "next/navigation";

import { TopicScreen } from "@/components/teacher/screens/topic-screen";
import { isTopicId } from "@/lib/teacher/topics";

export default async function TopicPage({ params }: PageProps<"/teacher/topics/[topicId]">) {
  const { topicId } = await params;
  if (!isTopicId(topicId)) notFound();
  return <TopicScreen topicId={topicId} />;
}
