import type { ReactNode } from "react";

import { CardPaint } from "./card-paint";
import { BlocksFragment, HeatmapFragment, TopicPickerFragment } from "./hiw-fragments";
import "./landing-sections.css";

/**
 * "How it works": composition of design/inspo/03. Centered two-line heading,
 * one-line subtitle, then three tall pastel cards (lavender, sky, mint) with a
 * centered title and a two-line description on top and a real Codey UI
 * fragment peeking up from the bottom, cropped by the card edge.
 */

type Card = {
  title: string;
  body: ReactNode;
  field: string;
  paint: "lavender" | "sky" | "mint";
  fragment: ReactNode;
};

const CARDS: Card[] = [
  {
    title: "The teacher picks a topic",
    body: (
      <>
        Codey&apos;s AI chooses problems
        <br className="hidden lg:block" /> from a prepared bank to match it.
      </>
    ),
    field: "linear-gradient(180deg, #CBD2F8 0%, #BFC8F5 55%, #B6C0F2 100%)",
    paint: "lavender",
    fragment: <TopicPickerFragment />,
  },
  {
    title: "Students build with blocks",
    body: (
      <>
        Python appears live as blocks snap.
        <br className="hidden lg:block" /> Three misses in a row bring a hint.
      </>
    ),
    field: "linear-gradient(180deg, #BCE2F8 0%, #AAD9F5 55%, #9DD2F2 100%)",
    paint: "sky",
    fragment: <BlocksFragment />,
  },
  {
    title: "The class lights up",
    body: (
      <>
        Every line is scored. The heatmap
        <br className="hidden lg:block" /> shows where the class gets stuck.
      </>
    ),
    field: "linear-gradient(180deg, #D3F0DA 0%, #C8EBD0 55%, #BEE6C7 100%)",
    paint: "mint",
    fragment: <HeatmapFragment />,
  },
];

export function HowItWorks() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-it-works-title"
      className="relative scroll-mt-24 overflow-x-clip px-5 pt-[104px] pb-[56px] sm:px-8 lg:pt-[144px] lg:pb-[72px]"
    >
      {/* Halftone cloud drifting off the right edge, as in the reference */}
      <div aria-hidden="true" className="ls-halftone-cloud" />

      <div className="relative mx-auto max-w-[1136px]">
        <header className="mx-auto max-w-[760px] text-center">
          <h2
            id="how-it-works-title"
            className="text-[clamp(2.25rem,4.2vw,3.5rem)] leading-[1.04] font-[560] tracking-[-0.04em] text-balance text-ink"
          >
            Practice that shows you
            <br className="hidden sm:block" /> where the class gets stuck
          </h2>
          <p className="mx-auto mt-[22px] max-w-[40rem] text-[clamp(16px,1.25vw,18px)] leading-[1.55] tracking-[-0.01em] text-ink-soft text-pretty">
            You pick the topic, students build or explain, and every line feeds a live heatmap.
          </p>
        </header>

        <ol className="mx-auto mt-[56px] grid max-w-[440px] gap-[20px] lg:mt-[72px] lg:max-w-none lg:grid-cols-3 lg:gap-[24px]">
          {CARDS.map((card, i) => (
            <li
              key={card.title}
              className="relative isolate h-[420px] overflow-hidden rounded-[24px] shadow-[0_1px_2px_rgb(22_22_22/0.03),0_24px_48px_-28px_rgb(40_44_80/0.35)] lg:h-[430px]"
              style={{ background: card.field }}
            >
              <CardPaint variant={card.paint} />
              <div className="relative z-[1] px-[24px] pt-[34px] text-center">
                <h3 className="text-[20px] leading-[1.2] font-semibold tracking-[-0.025em] text-ink">
                  <span className="sr-only">Step {i + 1}: </span>
                  {card.title}
                </h3>
                <p className="mt-[10px] text-[14.5px] leading-[1.45] text-ink/60">{card.body}</p>
              </div>
              {/* Fragments are drawn for a 362px card and centered: narrower cards crop the sides. */}
              <div className="absolute top-[148px] bottom-0 left-1/2 z-[2] w-[362px] -translate-x-1/2 lg:top-[156px]">
                {card.fragment}
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
