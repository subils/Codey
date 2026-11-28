/* Teacher view (owner: Alex). Spec: docs/PLAN.md (phases 3 and 4) and lib/contracts.ts. */

import { notFound } from "next/navigation";

import { TopicScreen } from "@/components/teacher/screens/topic-screen";
import { isTopicId } from "@/lib/teacher/topics";

export default async function TopicPage({ params }: PageProps<"/teacher/topics/[topicId]">) {
  const { topicId } = await params;
  if (!isTopicId(topicId)) notFound();
  return <TopicScreen topicId={topicId} />;
}
