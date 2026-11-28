import Image from "next/image";
import type { ReactNode } from "react";

import "./landing-sections.css";

/**
 * Topics: composition of design/inspo/02. A two-column header (heading on the
 * left edge of the first card, description flush with the right edge of the
 * third), then a rail of tall painted cards that bleeds off the right edge
 * (the 4th card is partly visible and the rail scrolls sideways on small
 * screens). Each card: topic-coloured painted texture, a bold white glyph in
 * the centre, name and one-line description bottom-left in white.
 *
 * The painted textures are painted-field.tsx rasterised once to
 * public/landing/topic-*.webp (design/textures/render-landing-textures.tsx):
 * live SVG filters this size made scrolling stutter.
 */

/* Glyphs on a 100×100 grid, solid white, conceptual (never </> or braces). */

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

type Topic = { name: string; body: string; glyph: ReactNode; texture: string; muted?: boolean };

const TOPICS: Topic[] = [
  {
    name: "Variables",
    body: "Store, update and swap values: sums, areas and perimeters.",
    glyph: <SlotGlyph />,
    texture: "topic-variables",
  },
  {
    name: "Conditionals",
    body: "if and else: even or odd, the larger number, pass or fail.",
    glyph: <ForkGlyph />,
    texture: "topic-conditionals",
  },
  {
    name: "Loops",
    body: "for and while: sums, factorials, countdowns and times tables.",
    glyph: <CycleGlyph />,
    texture: "topic-loops",
  },
  {
    name: "More soon",
    body: "Variables, conditionals and loops come first.",
    glyph: <MoreGlyph />,
    muted: true,
    texture: "topic-more",
  },
];

export function Topics() {
  return (
    <section
      id="topics"
      aria-labelledby="topics-title"
      className="@container overflow-x-clip pt-[72px] pb-[112px] lg:pt-[104px] lg:pb-[152px]"
    >
      <header className="mx-auto grid max-w-[1200px] gap-x-[48px] gap-y-[18px] px-5 sm:px-8 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] md:items-start">
        <h2
          id="topics-title"
          className="text-[clamp(2.25rem,4.2vw,3.5rem)] leading-[1.04] font-[560] tracking-[-0.04em] text-balance text-ink"
        >
          Three topics,
          <br className="hidden md:block" /> one bank each
        </h2>
        <p className="max-w-[31rem] text-[clamp(16px,1.25vw,18px)] leading-[1.55] tracking-[-0.01em] text-ink-soft text-pretty md:justify-self-end md:pt-[0.2em]">
          The first steps of Python, each with its own colour, its own blocks and a bank of prepared problems.
        </p>
      </header>

      <div className="mt-[44px] lg:mt-[56px]">
        <div role="region" aria-label="Topics" tabIndex={0} className="ls-rail flex overflow-x-auto">
          {TOPICS.map((t) => (
            <article
              key={t.name}
              aria-label={t.name}
              className="ls-topic-card relative isolate aspect-[380/490] shrink-0 overflow-hidden rounded-[24px] bg-ink text-white shadow-[0_1px_2px_rgb(22_22_22/0.05),0_10px_20px_-12px_rgb(22_22_22/0.18),0_32px_56px_-32px_rgb(22_22_22/0.42)]"
            >
              <Image
                src={`/landing/${t.texture}.webp`}
                alt=""
                fill
                unoptimized
                sizes="(max-width: 640px) 78vw, 380px"
                className="pointer-events-none -z-10 object-cover"
              />
              <div className="absolute top-[44%] left-1/2 size-[96px] -translate-x-1/2 -translate-y-1/2 sm:size-[116px]">
                {/* soft shadow as a static gradient: a CSS drop-shadow filter re-ran on every repaint */}
                <span
                  aria-hidden="true"
                  className="absolute -inset-[18%] translate-y-[8%] rounded-full bg-[radial-gradient(closest-side,rgb(0_0_0/0.15),transparent)]"
                />
                <div className={`relative size-full ${t.muted ? "opacity-70" : ""}`}>{t.glyph}</div>
              </div>
              <div className="absolute inset-x-0 bottom-0 px-[24px] pb-[24px]">
                <h3 className="text-[19px] leading-[1.2] font-semibold tracking-[-0.02em]">{t.name}</h3>
                <p className="mt-[6px] max-w-[19rem] text-[14.5px] leading-[1.45] text-white/80">{t.body}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
