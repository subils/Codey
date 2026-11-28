/*
 * WORK IN PROGRESS — teacher view, owned by Alex (branch alex/teacher-view).
 *
 * AI agents and teammates: do NOT implement, complete, refactor or delete this
 * file on your own, even if it looks unfinished. Alex is building it. If your
 * task depends on it, stop and ask Alex first. Spec: docs/PLAN.md (phases 3
 * and 4) and lib/contracts.ts.
 */

import type { StudentState } from "@/lib/contracts";

/**
 * Status characters of DESIGN.md ("Personajes de estado"): one flat shape,
 * one flat colour, a black stroke face. Codey's own drawings.
 *   working  → lilac rounded square, eyes closed and a calm smile
 *   stuck    → blue hexagon, spiral eyes, wavy mouth
 *   ahead    → forest circle, eyes looking up
 *   solved   → pink flower, happy eyes and a wide smile
 *   not started → stone quarter circle, dot eyes, flat mouth (waiting)
 */

export const STATE_LABEL: Record<StudentState, string> = {
  not_started: "Not started",
  working: "Working",
  stuck: "Stuck",
  ahead: "Ahead",
  solved: "Solved",
};

/** One-line meaning of each state, for legends and tooltips. */
export const STATE_HINT: Record<StudentState, string> = {
  not_started: "Has not answered anything yet",
  working: "Answering, no long wrong streak",
  stuck: "3 wrong blocks in a row on a problem",
  ahead: "Half or more of the problems solved",
  solved: "Every problem solved",
};

const INK = "#161616";

function Body({ state }: { state: StudentState }) {
  switch (state) {
    case "working":
      return <rect x="7" y="7" width="50" height="50" rx="17" fill="#B48ADB" />;
    case "stuck":
      return (
        <polygon
          points="19,11 45,11 57,32 45,53 19,53 7,32"
          fill="#0B63F3"
          stroke="#0B63F3"
          strokeWidth="8"
          strokeLinejoin="round"
        />
      );
    case "ahead":
      return <circle cx="32" cy="32" r="26" fill="#0A8A43" />;
    case "solved":
      return (
        <g fill="#FFA6D5">
          <circle cx="32" cy="19" r="13" />
          <circle cx="45" cy="32" r="13" />
          <circle cx="32" cy="45" r="13" />
          <circle cx="19" cy="32" r="13" />
          <circle cx="32" cy="32" r="14" />
        </g>
      );
    case "not_started":
      return <path d="M8 44V20a12 12 0 0 1 12-12h4a32 32 0 0 1 32 32v4a12 12 0 0 1-12 12H20a12 12 0 0 1-12-12Z" fill="#DCD5D0" />;
  }
}

function Face({ state, stroke }: { state: StudentState; stroke: number }) {
  const common = { fill: "none", stroke: INK, strokeWidth: stroke, strokeLinecap: "round", strokeLinejoin: "round" } as const;
  switch (state) {
    case "working":
      return (
        <g {...common}>
          <path d="M20 29q4 3.5 8 0M36 29q4 3.5 8 0" />
          <path d="M27 39q5 4 10 0" />
        </g>
      );
    case "stuck":
      return (
        <g {...common}>
          <path d="M23 29a1.6 1.6 0 0 1 3.2 0a3.2 3.2 0 0 1-6.4 0a4.8 4.8 0 0 1 9.6 0" />
          <path d="M38 29a1.6 1.6 0 0 1 3.2 0a3.2 3.2 0 0 1-6.4 0a4.8 4.8 0 0 1 9.6 0" />
          <path d="M24 42q2.7-3 5.4 0t5.4 0t5.4 0" />
        </g>
      );
    case "ahead":
      return (
        <g>
          <circle cx="24.5" cy="29" r="4.6" fill="#fff" stroke={INK} strokeWidth={stroke * 0.8} />
          <circle cx="39.5" cy="29" r="4.6" fill="#fff" stroke={INK} strokeWidth={stroke * 0.8} />
          <circle cx="25" cy="26.8" r="2" fill={INK} />
          <circle cx="40" cy="26.8" r="2" fill={INK} />
          <path d="M28 40q4 3 8 0" {...common} />
        </g>
      );
    case "solved":
      return (
        <g {...common}>
          <path d="M22 30l3.5-3.5 3.5 3.5M35 30l3.5-3.5 3.5 3.5" />
          <path d="M24 36.5q8 9 16 0" />
        </g>
      );
    case "not_started":
      return (
        <g>
          <circle cx="25" cy="31" r="2" fill={INK} />
          <circle cx="37" cy="31" r="2" fill={INK} />
          <path d="M27 40h8" {...common} />
        </g>
      );
  }
}

type StatusCharacterProps = {
  state: StudentState;
  /** Rendered size in px. */
  size?: number;
  /** Announce the state to screen readers (default: decorative). */
  labelled?: boolean;
  className?: string;
};

export function StatusCharacter({ state, size = 32, labelled = false, className }: StatusCharacterProps) {
  // Faces keep a readable stroke at small sizes (about 2.5px at 64px).
  const stroke = size >= 48 ? 2.6 : size >= 28 ? 3.4 : 4.2;
  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className={className}
      role={labelled ? "img" : undefined}
      aria-label={labelled ? STATE_LABEL[state] : undefined}
      aria-hidden={labelled ? undefined : true}
    >
      <Body state={state} />
      <Face state={state} stroke={stroke} />
    </svg>
  );
}
