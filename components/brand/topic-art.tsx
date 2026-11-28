import Image from "next/image";

import type { TopicId } from "@/lib/contracts";

/*
 * Topic artwork shared by the landing, the student worksheet and the teacher
 * dashboard: the topic's painted texture (public/landing/topic-*.webp,
 * rendered by design/textures/render-landing-textures.tsx) with its bold
 * white glyph. Glyphs sit on a 100×100 grid and are conceptual, never </> or
 * braces (DESIGN.md).
 */

export type TopicArtKey = TopicId | "more";

/** Variables: a value dropped into a labelled slot. */
function SlotGlyph() {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className="size-full" fill="#fff">
      <rect x="32" y="14" width="36" height="36" rx="10" />
      <path d="M8 40h17v26a9 9 0 0 0 9 9h32a9 9 0 0 0 9-9V40h17v30a22 22 0 0 1-22 22H30A22 22 0 0 1 8 70Z" />
    </svg>
  );
}

/** Conditionals: a decision that forks into two paths. */
function ForkGlyph() {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className="size-full">
      <g fill="none" stroke="#fff" strokeWidth="15" strokeLinecap="round" strokeLinejoin="round">
        <path d="M50 74v18" />
        <path d="M36 52C23 46 17 36 17 24V10" />
        <path d="M64 52c13-6 19-16 19-28V10" />
      </g>
      <path fill="#fff" d="M44.3 36.8a8 8 0 0 1 11.4 0l14 14a8 8 0 0 1 0 11.4l-14 14a8 8 0 0 1-11.4 0l-14-14a8 8 0 0 1 0-11.4Z" />
    </svg>
  );
}

/** Loops: a cycle that comes back around. */
function CycleGlyph() {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className="size-full">
      <path d="M73 34.7A30 30 0 1 1 35 28" fill="none" stroke="#fff" strokeWidth="15" strokeLinecap="round" />
      <path fill="#fff" stroke="#fff" strokeWidth="6" strokeLinejoin="round" d="M50.5 19.5 39 43 24 17Z" />
    </svg>
  );
}

function MoreGlyph() {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className="size-full" fill="#fff">
      <circle cx="20" cy="50" r="11" />
      <circle cx="50" cy="50" r="11" />
      <circle cx="80" cy="50" r="11" />
    </svg>
  );
}

const GLYPHS: Record<TopicArtKey, () => React.JSX.Element> = {
  variables: SlotGlyph,
  conditionals: ForkGlyph,
  loops: CycleGlyph,
  more: MoreGlyph,
};

/** The topic's white glyph alone (fills its box). */
export function TopicGlyph({ topic }: { topic: TopicArtKey }) {
  const Glyph = GLYPHS[topic];
  return <Glyph />;
}

/**
 * Painted texture + centred glyph, filling a positioned parent (give the
 * parent a size, `relative`, `overflow-hidden` and a radius). `glyphClass`
 * sizes the glyph box (default 40% of the parent's width).
 */
export function TopicArt({
  topic,
  sizes = "380px",
  glyphClass = "w-[40%]",
  muted = false,
}: {
  topic: TopicArtKey;
  sizes?: string;
  glyphClass?: string;
  muted?: boolean;
}) {
  return (
    <>
      <Image
        src={`/landing/topic-${topic}.webp`}
        alt=""
        fill
        unoptimized
        sizes={sizes}
        className="pointer-events-none -z-10 object-cover"
      />
      <div className={`absolute top-1/2 left-1/2 aspect-square -translate-x-1/2 -translate-y-1/2 ${glyphClass}`}>
        {/* soft shadow as a static gradient: a CSS drop-shadow filter re-ran on every repaint */}
        <span
          aria-hidden="true"
          className="absolute -inset-[18%] translate-y-[8%] rounded-full bg-[radial-gradient(closest-side,rgb(0_0_0/0.15),transparent)]"
        />
        <div className={`relative size-full ${muted ? "opacity-70" : ""}`}>
          <TopicGlyph topic={topic} />
        </div>
      </div>
    </>
  );
}
