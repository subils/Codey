/*
 * WORK IN PROGRESS — teacher view, owned by Alex (branch alex/teacher-view).
 *
 * AI agents and teammates: do NOT implement, complete, refactor or delete this
 * file on your own, even if it looks unfinished. Alex is building it. If your
 * task depends on it, stop and ask Alex first. Spec: docs/PLAN.md (phases 3
 * and 4) and lib/contracts.ts.
 */

import Link from "next/link";

import type { TopicId } from "@/lib/contracts";
import { TOPIC_LOOK } from "@/lib/teacher/topics";

/** Codey's own topic glyphs (stroke, 48×48), drawn in the topic colour. */
export function TopicGlyph({ topicId, className }: { topicId: TopicId; className?: string }) {
  const common = {
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 3,
    strokeLinecap: "round",
    strokeLinejoin: "round",
  } as const;
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" className={className}>
      {topicId === "variables" && (
        <g {...common}>
          {/* a block dropping into a named slot */}
          <rect x="15" y="6" width="18" height="12" rx="3.5" />
          <path d="M24 21v5M20.5 23 24 26.5 27.5 23" />
          <path d="M8 30v8a4 4 0 0 0 4 4h24a4 4 0 0 0 4-4v-8" />
          <path d="M16 36h16" />
        </g>
      )}
      {topicId === "conditionals" && (
        <g {...common}>
          {/* a decision that forks */}
          <path d="M24 5 34 15 24 25 14 15Z" />
          <path d="M24 25v4M24 29 12 41M24 29l12 12" />
          <path d="M8.5 37.5 12 41l3.5-3.5M32.5 37.5 36 41l3.5-3.5" />
        </g>
      )}
      {topicId === "loops" && (
        <g {...common}>
          {/* a cycle with an arrow */}
          <path d="M38 24a14 14 0 1 1-4.1-9.9" />
          <path d="M35 6v8.5h-8.5" />
          <circle cx="24" cy="24" r="3" />
        </g>
      )}
    </svg>
  );
}

type TopicCardProps = {
  topicId: TopicId;
  /** Problems of this topic in the active session. */
  problemCount: number;
  role: "now" | "before" | null;
  /** Share (0–1) of tries on the topic that ended solved, or null. */
  solvedShare: number | null;
};

/**
 * Folder card of the reference dashboard (08): soft paper sheets peeking out
 * of a pocket. The topic the class is on now is filled with its colour.
 */
export function TopicCard({ topicId, problemCount, role, solvedShare }: TopicCardProps) {
  const look = TOPIC_LOOK[topicId];
  const current = role === "now";
  const fill = current
    ? `linear-gradient(180deg, color-mix(in oklab, ${look.color} 62%, white), color-mix(in oklab, ${look.color} 88%, white))`
    : undefined;

  return (
    <Link
      href={`/teacher/topics/${topicId}`}
      aria-label={`${look.label}${current ? ", current topic" : role === "before" ? ", previous topic" : ""}`}
      className="group relative block aspect-[1/0.92] min-h-[220px] focus-visible:outline-offset-4"
    >
      {/* paper sheets */}
      <span
        aria-hidden="true"
        className="absolute inset-x-[12%] top-[2%] h-[40%] rounded-[16px] border border-line bg-surface shadow-soft transition-transform duration-300 group-hover:-translate-y-[6px]"
      />
      <span
        aria-hidden="true"
        className="absolute inset-x-[6%] top-[8%] h-[40%] rotate-[-2deg] rounded-[16px] border border-line bg-surface transition-transform duration-300 group-hover:-translate-y-[3px] group-hover:rotate-[-3deg]"
      />

      {/* pocket */}
      <span
        className={`absolute inset-x-0 top-[22%] bottom-0 flex flex-col justify-between rounded-[24px] border px-5 pt-5 pb-4 shadow-soft transition-shadow duration-300 group-hover:shadow-lift ${
          current ? "border-transparent" : "border-line bg-gradient-to-b from-surface to-surface-sunk"
        }`}
        style={fill ? { background: fill } : undefined}
      >
        <span className="flex items-start justify-between gap-3">
          <span style={{ color: current ? "var(--color-ink)" : look.color }}>
            <TopicGlyph topicId={topicId} className="size-[38px]" />
          </span>
          {role && (
            <span
              className={`rounded-full px-[10px] py-[3px] text-[11.5px] font-semibold ${
                current ? "bg-ink text-surface" : "border border-line bg-surface text-ink-soft"
              }`}
            >
              {current ? "Now" : "Before"}
            </span>
          )}
        </span>
        <span className="block">
          <span className="block text-[19px] leading-[1.15] font-semibold tracking-[-0.02em] text-ink">{look.label}</span>
          <span className={`mt-1 block text-[13px] ${current ? "text-ink/75" : "text-ink-soft"}`}>
            {problemCount === 0
              ? "Not in this session yet"
              : `${problemCount} ${problemCount === 1 ? "problem" : "problems"} in this session`}
          </span>
          <span className={`mt-3 block text-[12px] tabular-nums ${current ? "text-ink/70" : "text-ink-faint"}`}>
            {solvedShare === null ? look.blurb : `${Math.round(solvedShare * 100)}% of tries solved`}
          </span>
        </span>
      </span>
    </Link>
  );
}
