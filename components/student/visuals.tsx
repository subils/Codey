import type { CSSProperties, ReactNode } from "react";

import type { TopicId } from "@/lib/contracts";

/*
 * Visual atoms of the student screen: stroke icons (one family: 16px grid,
 * 1.6 stroke, round caps), Codey's own flat characters (DESIGN.md "Personajes
 * de estado": one shape, one flat colour, a black stroke face) and the topic
 * colours.
 */

// ------------------------------------------------------------------- topics

/** `on` is the text colour on the topic colour (≥4.5:1): ink on sky and orange, white on plum. */
export const TOPIC_META: Record<TopicId, { color: string; soft: string; ink: string; on: string; label: string }> = {
  variables: { color: "#19A7FF", soft: "#E3F4FF", ink: "#0A5E99", on: "#161616", label: "Variables" },
  conditionals: { color: "#9A62C8", soft: "#F1E8FA", ink: "#6A3BA6", on: "#FFFFFF", label: "Conditionals" },
  loops: { color: "#FF7A00", soft: "#FFF1E3", ink: "#A64F00", on: "#161616", label: "Loops" },
};

export function topicStyle(topic: TopicId): CSSProperties {
  const meta = TOPIC_META[topic];
  return { "--topic": meta.color, "--topic-soft": meta.soft, "--topic-ink": meta.ink, "--topic-on": meta.on } as CSSProperties;
}

// -------------------------------------------------------------------- icons

function Icon({ children, className = "size-4" }: { children: ReactNode; className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {children}
    </svg>
  );
}

export const ArrowRight = ({ className }: { className?: string }) => (
  <Icon className={className}>
    <path d="M2.5 8h10M8.5 4l4 4-4 4" />
  </Icon>
);
export const ArrowDown = ({ className }: { className?: string }) => (
  <Icon className={className}>
    <path d="M8 2.5v10M4 8.5l4 4 4-4" />
  </Icon>
);
export const Check = ({ className }: { className?: string }) => (
  <Icon className={className}>
    <path d="M3 8.5l3.2 3L13 4.5" />
  </Icon>
);
export const Bulb = ({ className }: { className?: string }) => (
  <Icon className={className}>
    <path d="M6 12.5h4M6.6 14.5h2.8M5.6 10.4A4.5 4.5 0 1 1 10.4 10.4c-.5.4-.8 1-.8 1.6H6.4c0-.6-.3-1.2-.8-1.6Z" />
  </Icon>
);
export const Offline = ({ className }: { className?: string }) => (
  <Icon className={className}>
    <path d="M2 2l12 12M5.2 8.6a4 4 0 0 1 2.2-1.1M1.8 5.6A9 9 0 0 1 5 3.7M14.2 5.6a9 9 0 0 0-5.6-2.5M10.8 8.6l-.4-.3M8 12.5h.01" />
  </Icon>
);
export const Retry = ({ className }: { className?: string }) => (
  <Icon className={className}>
    <path d="M13 3.5v3.2H9.8M12.6 6.5A5 5 0 1 0 13 10" />
  </Icon>
);
export const BlocksIcon = ({ className }: { className?: string }) => (
  <Icon className={className}>
    <path d="M2.5 3.5h7M2.5 3.5v3h3v2h6v-2M5.5 11.5h6" />
  </Icon>
);
export const LinesIcon = ({ className }: { className?: string }) => (
  <Icon className={className}>
    <path d="M2.5 4h6M2.5 8h11M2.5 12h8" />
  </Icon>
);

/** The session overview: the sheets of today's worksheet. */
export const SessionIcon = ({ className }: { className?: string }) => (
  <Icon className={className}>
    <rect x="2.5" y="2.5" width="4.5" height="4.5" rx="1.2" />
    <rect x="9" y="2.5" width="4.5" height="4.5" rx="1.2" />
    <rect x="2.5" y="9" width="4.5" height="4.5" rx="1.2" />
    <rect x="9" y="9" width="4.5" height="4.5" rx="1.2" />
  </Icon>
);
export const Plus = ({ className }: { className?: string }) => (
  <Icon className={className}>
    <path d="M8 3.5v9M3.5 8h9" />
  </Icon>
);
export const Minus = ({ className }: { className?: string }) => (
  <Icon className={className}>
    <path d="M3.5 8h9" />
  </Icon>
);
export const Recenter = ({ className }: { className?: string }) => (
  <Icon className={className}>
    <path d="M2.5 5.5v-3h3M10.5 2.5h3v3M13.5 10.5v3h-3M5.5 13.5h-3v-3" />
    <circle cx="8" cy="8" r="1.6" />
  </Icon>
);

/** Topic glyphs, stroke version of the landing's topic cards. */
export function TopicGlyph({ topic, className = "size-5" }: { topic: TopicId; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      {topic === "variables" && (
        <>
          <rect x="8.5" y="3.5" width="7" height="7" rx="2" />
          <path d="M4 11v5a4 4 0 0 0 4 4h8a4 4 0 0 0 4-4v-5" />
        </>
      )}
      {topic === "conditionals" && (
        <>
          <path d="M12 16v5M8.5 13C6 12 5 10 5 7.5V3M15.5 13c2.5-1 3.5-3 3.5-5.5V3" />
          <path d="M12 9.5l3 3-3 3-3-3Z" />
        </>
      )}
      {topic === "loops" && (
        <>
          <path d="M17.5 7.5A7 7 0 1 1 10 5.2" />
          <path d="M14 3.5 10 5l2.5 3.5" />
        </>
      )}
    </svg>
  );
}

// --------------------------------------------------------------- characters

export type Mood = "calm" | "attentive" | "confused" | "solved";
export type Shape = "circle" | "flower" | "hexagon" | "squircle" | "stack" | "quarter";

function Body({ shape, color }: { shape: Shape; color: string }) {
  switch (shape) {
    case "circle":
      return <circle cx="32" cy="32" r="29" fill={color} />;
    case "flower":
      return (
        <g fill={color}>
          <circle cx="20" cy="20" r="15" />
          <circle cx="44" cy="20" r="15" />
          <circle cx="20" cy="44" r="15" />
          <circle cx="44" cy="44" r="15" />
          <circle cx="32" cy="32" r="16" />
        </g>
      );
    case "hexagon":
      return <path d="M18 7h28l14 25-14 25H18L4 32Z" fill={color} stroke={color} strokeWidth="6" strokeLinejoin="round" />;
    case "squircle":
      return <rect x="4" y="4" width="56" height="56" rx="17" fill={color} />;
    case "stack":
      return (
        <g fill={color}>
          <rect x="6" y="5" width="52" height="22" rx="11" />
          <rect x="3" y="21" width="58" height="22" rx="11" />
          <rect x="7" y="37" width="50" height="22" rx="11" />
        </g>
      );
    case "quarter":
      return <path d="M7 58V12a4 4 0 0 1 4-4h2a45 45 0 0 1 45 45v1a4 4 0 0 1-4 4Z" fill={color} />;
  }
}

function Face({ mood }: { mood: Mood }) {
  const stroke = { fill: "none", stroke: "#161616", strokeWidth: 2.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  switch (mood) {
    case "calm":
      return (
        <g {...stroke}>
          <path d="M20.5 28.5q3.5 3.5 7 0M36.5 28.5q3.5 3.5 7 0" />
          <path d="M25 37q7 5 14 0" />
        </g>
      );
    case "attentive":
      return (
        <g>
          <circle cx="24" cy="29" r="6" fill="#fff" />
          <circle cx="40" cy="29" r="6" fill="#fff" />
          <circle cx="25" cy="30" r="3" fill="#161616" />
          <circle cx="41" cy="30" r="3" fill="#161616" />
          <path d="M28 40.5h8" {...stroke} />
        </g>
      );
    case "confused":
      return (
        <g>
          <circle cx="23" cy="30" r="6.5" fill="#fff" />
          <circle cx="23.5" cy="30.5" r="3" fill="#161616" />
          <circle cx="41" cy="30" r="6.5" fill="#fff" />
          <path d="M41 30.5a1.6 1.6 0 1 1 1.6-1.6 3.2 3.2 0 1 1-3.2-3.2 4.6 4.6 0 0 1 4.6 4.6" fill="none" stroke="#FF7A00" strokeWidth="1.8" strokeLinecap="round" />
        </g>
      );
    case "solved":
      return (
        <g {...stroke}>
          <path d="M20.5 29.5q3.5-4 7 0M36.5 29.5q3.5-4 7 0" />
          <path d="M23 36.5q9 9 18 0Z" fill="#161616" />
        </g>
      );
  }
}

export function Character({
  shape,
  color,
  mood,
  className = "size-16",
  label,
}: {
  shape: Shape;
  color: string;
  mood: Mood;
  className?: string;
  label?: string;
}) {
  return (
    <svg viewBox="0 0 64 64" role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} className={className}>
      <Body shape={shape} color={color} />
      <Face mood={mood} />
    </svg>
  );
}

const AVATARS: { shape: Shape; color: string }[] = [
  { shape: "stack", color: "#B48ADB" },
  { shape: "circle", color: "#FFA6D5" },
  { shape: "squircle", color: "#19A7FF" },
  { shape: "quarter", color: "#FFC40D" },
  { shape: "flower", color: "#FF6FB5" },
  { shape: "hexagon", color: "#0B63F3" },
  { shape: "circle", color: "#FF9E0C" },
  { shape: "squircle", color: "#9A62C8" },
];

/** Same name → same character, Kahoot style. */
export function avatarFor(name: string) {
  let hash = 0;
  for (const ch of name.trim().toLowerCase()) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return AVATARS[hash % AVATARS.length];
}

export function Spinner({ className = "size-[14px]" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className={`animate-spin motion-reduce:animate-none ${className}`}>
      <circle cx="8" cy="8" r="6.2" fill="none" stroke="currentColor" strokeOpacity="0.18" strokeWidth="2" />
      <path d="M8 1.8A6.2 6.2 0 0 1 14.2 8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
