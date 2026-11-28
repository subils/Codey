import type { ProblemPickOutput, SessionStatus, TopicId } from "@/lib/contracts";

/*
 * Pure part of the topic switch (POST /api/sessions/[id]/topic, Alex + David
 * guide, phase 2): the teacher moves the class to another topic WITHOUT
 * closing the session, so the heatmap, the progress and the memory of the
 * morning stay in one place. Rules, as in the ChangeTopicInput contract:
 *   1. same topic as now → nothing changes (200 with the session);
 *   2. the topic already has problems in the session → only topic_id, no AI;
 *   3. new topic → the AI picks among the topic's problems not in the session
 *      yet, appended after the last position, then topic_id.
 * No database or AI here, so it is testable with `npm run test:topic-switch`.
 */

export type SwitchableSession = {
  status: SessionStatus;
  topicId: TopicId;
  /** Problems already in the session, any topic. Positions start at 1. */
  problems: readonly { problemId: string; topicId: TopicId; position: number }[];
};

export type TopicSwitchPlan =
  | { kind: "rejected"; status: 409; error: string }
  /** Rule 1: already on this topic. */
  | { kind: "unchanged" }
  /** Rule 2: the topic has problems in the session; only update topic_id. */
  | { kind: "switch_only" }
  /** Rule 3: ask the AI, then append its picks from `firstPosition`. */
  | { kind: "append"; firstPosition: number; alreadyInSession: string[] };

export function planTopicSwitch(session: SwitchableSession, newTopicId: TopicId): TopicSwitchPlan {
  if (session.status !== "active") {
    return { kind: "rejected", status: 409, error: "This session is closed. Open a new one instead." };
  }
  if (session.topicId === newTopicId) return { kind: "unchanged" };
  if (session.problems.some((p) => p.topicId === newTopicId)) return { kind: "switch_only" };

  const positions = session.problems.map((p) => p.position);
  return {
    kind: "append",
    firstPosition: positions.length > 0 ? Math.max(...positions) + 1 : 1,
    alreadyInSession: session.problems.map((p) => p.problemId),
  };
}

/**
 * Picks that can be stored: drops any problem already in the session (the
 * primary key is session + problem) and repeated ids, keeping the AI's order.
 */
export function appendablePicks(
  picks: ProblemPickOutput["problems"],
  alreadyInSession: readonly string[],
): ProblemPickOutput["problems"] {
  const seen = new Set(alreadyInSession);
  return picks.filter((pick) => {
    if (seen.has(pick.problemId)) return false;
    seen.add(pick.problemId);
    return true;
  });
}
