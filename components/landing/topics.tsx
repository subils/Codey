import type { ReactNode } from "react";

import "./landing-sections.css";
import { PaintedField, type Palette } from "./painted-field";

/**
 * Topics: composition of design/inspo/02. Left-aligned heading and two-line
 * subtitle, then a rail of tall painted cards that bleeds off the right edge
 * (the 4th card is partly visible and the rail scrolls sideways on small
 * screens). Each card: topic-coloured painted texture, a bold white glyph in
 * the centre, name and one-line description bottom-left in white.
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

type Topic = { name: string; body: string; glyph: ReactNode; palette: Palette; muted?: boolean };

const TOPICS: Topic[] = [
  {
    name: "Variables",
    body: "Store, update and swap values: sums, areas and perimeters.",
    glyph: <SlotGlyph />,
    palette: {
      id: "topic-variables",
      seed: 3,
      base: ["#5BC0FF", "#1679E6"],
      wash: [
        [70, 80, 150, 110, "#BDE6FF", 0.9],
        [320, 60, 120, 120, "#E3F4FF", 0.75],
        [300, 260, 170, 120, "#0B63F3", 0.75],
        [60, 330, 160, 130, "#19A7FF", 0.9],
        [200, 460, 220, 90, "#0A4FC2", 0.8],
        [190, 170, 90, 70, "#7FD0FF", 0.7],
      ],
      dabs: [
        [110, 140, 40, 26, "#E9F7FF", 0.55],
        [270, 120, 34, 20, "#9ADAFF", 0.6],
        [80, 250, 36, 22, "#0E78F0", 0.5],
        [320, 380, 46, 28, "#5BC0FF", 0.5],
        [160, 390, 40, 22, "#0B63F3", 0.45],
        [230, 40, 30, 18, "#FFFFFF", 0.4],
      ],
    },
  },
  {
    name: "Conditionals",
    body: "if and else: even or odd, the larger number, pass or fail.",
    glyph: <ForkGlyph />,
    palette: {
      id: "topic-conditionals",
      seed: 21,
      base: ["#C3A4EA", "#7A47B6"],
      wash: [
        [300, 90, 160, 130, "#F2E6FF", 0.85],
        [70, 120, 130, 110, "#B48ADB", 0.9],
        [260, 300, 160, 130, "#9A62C8", 0.9],
        [60, 380, 170, 120, "#6A3BA6", 0.85],
        [330, 450, 150, 90, "#F9CDE5", 0.55],
        [180, 200, 110, 80, "#DCD0FA", 0.6],
      ],
      dabs: [
        [120, 60, 40, 24, "#FFFFFF", 0.35],
        [300, 200, 36, 22, "#C9A9F0", 0.55],
        [90, 280, 40, 24, "#8150BD", 0.5],
        [250, 410, 46, 26, "#5B2F96", 0.45],
        [340, 320, 30, 20, "#F9CDE5", 0.45],
      ],
    },
  },
  {
    name: "Loops",
    body: "for and while: sums, factorials, countdowns and times tables.",
    glyph: <CycleGlyph />,
    palette: {
      id: "topic-loops",
      seed: 41,
      base: ["#FFAE3D", "#F06A00"],
      wash: [
        [80, 70, 150, 110, "#FFD36B", 0.9],
        [310, 120, 130, 120, "#FFE7B0", 0.7],
        [280, 300, 170, 130, "#FF7A00", 0.9],
        [70, 300, 150, 120, "#FF9E0C", 0.85],
        [190, 470, 230, 100, "#D25400", 0.75],
        [200, 190, 90, 70, "#FFC40D", 0.6],
      ],
      dabs: [
        [130, 140, 40, 24, "#FFE29A", 0.55],
        [290, 60, 34, 20, "#FFF3D6", 0.5],
        [70, 210, 34, 22, "#E86F00", 0.5],
        [320, 390, 46, 26, "#FFB347", 0.45],
        [150, 380, 42, 24, "#C94F00", 0.45],
      ],
    },
  },
  {
    name: "More soon",
    body: "Variables, conditionals and loops come first.",
    glyph: <MoreGlyph />,
    muted: true,
    palette: {
      id: "topic-more",
      seed: 57,
      base: ["#4A4A50", "#232327"],
      wash: [
        [90, 90, 150, 110, "#6A6A72", 0.8],
        [300, 280, 160, 130, "#38383E", 0.9],
        [80, 400, 150, 110, "#1A1A1D", 0.8],
      ],
      dabs: [
        [200, 160, 40, 24, "#7C7C84", 0.4],
        [260, 420, 40, 24, "#111113", 0.5],
      ],
    },
  },
];

export function Topics() {
  return (
    <section aria-labelledby="topics-title" className="overflow-x-clip pt-[72px] pb-[112px] lg:pt-[104px] lg:pb-[152px]">
      <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
        <header className="lg:pl-[68px]">
          <h2 id="topics-title" className="text-[clamp(1.75rem,2.6vw,2.25rem)] leading-[1.1] font-semibold tracking-[-0.035em] text-ink">
            Three topics, one bank each
          </h2>
          <p className="mt-[18px] max-w-[30rem] text-[17px] leading-[1.55] tracking-[-0.01em] text-ink-soft">
            The first steps of Python, each with its own colour,
            <br className="hidden sm:block" /> its own blocks and a bank of prepared problems.
          </p>
        </header>
      </div>

      <div
        role="region"
        aria-label="Topics"
        tabIndex={0}
        className={`ls-rail mt-[44px] flex gap-[16px] overflow-x-auto pb-[8px] sm:gap-[20px] lg:mt-[52px]`}
      >
        {TOPICS.map((t) => (
          <article
            key={t.name}
            aria-label={t.name}
            className="relative isolate aspect-[380/490] w-[min(78vw,380px)] shrink-0 overflow-hidden rounded-[24px] text-white shadow-[0_1px_2px_rgb(22_22_22/0.04),0_24px_48px_-28px_rgb(22_22_22/0.45)]"
          >
            <PaintedField palette={t.palette} />
            <div
              className={`absolute top-[44%] left-1/2 size-[96px] sm:size-[116px] -translate-x-1/2 -translate-y-1/2 drop-shadow-[0_6px_18px_rgb(0_0_0/0.16)] ${
                t.muted ? "opacity-70" : ""
              }`}
            >
              {t.glyph}
            </div>
            <div className="absolute inset-x-0 bottom-0 px-[24px] pb-[24px]">
              <h3 className="text-[19px] leading-[1.2] font-semibold tracking-[-0.02em]">{t.name}</h3>
              <p className="mt-[6px] max-w-[19rem] text-[14.5px] leading-[1.45] text-white/80">{t.body}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
