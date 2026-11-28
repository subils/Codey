import type { ProblemPickOutput, SessionStatus, TopicId } from "@/lib/contracts";

/*
 * Pure part of the topic switch (POST /api/sessions/[id]/topic, Alex + David
 * guide, phase 2): the teacher moves the class to another topic WITHOUT
 * closing the session, so the heatmap, the progress and the memory of the
 * morning stay in one place. The new topic's problems are appended after the
 * ones already in the session. No database or AI here, so it is testable
 * with `npm run test:topic-switch`.
 */

export type SwitchableSession = {
  status: SessionStatus;
  topicId: TopicId;
  /** Problems already in the session, any topic. */
  problems: readonly { problemId: string; position: number }[];
};

export type TopicSwitchPlan =
  | { ok: false; status: 409; error: string }
  | {
      ok: true;
      /** Position of the first appended problem. */
      firstPosition: number;
      /** Ids the AI must not pick again (they are already in the session). */
      alreadyInSession: string[];
    };

/** Whether the switch can happen, and where the new problems start. */
export function planTopicSwitch(session: SwitchableSession, newTopicId: TopicId): TopicSwitchPlan {
  if (session.status !== "active") {
    return { ok: false, status: 409, error: "This session is closed. Open a new one instead." };
  }
  if (session.topicId === newTopicId) {
    return { ok: false, status: 409, error: "The session is already on this topic." };
  }
  const positions = session.problems.map((p) => p.position);
  return {
    ok: true,
    firstPosition: positions.length > 0 ? Math.max(...positions) + 1 : 0,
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
