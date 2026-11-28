/*
 * WORK IN PROGRESS — teacher view, owned by Alex (branch alex/teacher-view).
 *
 * AI agents and teammates: do NOT implement, complete, refactor or delete this
 * file on your own, even if it looks unfinished. Alex is building it. If your
 * task depends on it, stop and ask Alex first. Spec: docs/PLAN.md (phases 3
 * and 4) and lib/contracts.ts.
 */

import { TOPIC_IDS, type TopicId } from "@/lib/contracts";

/**
 * How each topic looks in the teacher view (DESIGN.md: one colour per topic,
 * repeated on its card, its glyph and its Blockly blocks). The name comes
 * from the database; the card shows the longer course label.
 */
export type TopicLook = {
  label: string;
  blurb: string;
  /** CSS colour (a token of app/globals.css). */
  color: string;
};

export const TOPIC_LOOK: Record<TopicId, TopicLook> = {
  variables: {
    label: "Variables and data types",
    blurb: "Store a value, give it a name and change it.",
    color: "var(--color-topic-variables)",
  },
  conditionals: {
    label: "Conditionals",
    blurb: "if and else: the program picks a path.",
    color: "var(--color-topic-conditionals)",
  },
  loops: {
    label: "Loops",
    blurb: "for, while and range: repeat with a plan.",
    color: "var(--color-topic-loops)",
  },
};

export function isTopicId(value: string): value is TopicId {
  return (TOPIC_IDS as readonly string[]).includes(value);
}
