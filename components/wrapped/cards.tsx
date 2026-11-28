"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

import { TopicArt } from "@/components/brand/topic-art";
import { Character, TOPIC_META, type Mood } from "@/components/student/visuals";
import type { AwardKind, TopicId, WrappedCard, WrappedCardKind, WrappedPerson } from "@/lib/contracts";

/*
 * The nine cards of Codey Wrapped. Pure views of a `WrappedCard`: the same
 * component renders on the teacher's projector and on every student laptop.
 * Each card owns a full-bleed field (FIELDS) and one authored entrance
 * (wrapped.css). Sizes follow the viewport so a 1280×720 projector and a
 * 1440×900 laptop read the same.
 */

export type Field = { field: string; ink: string; soft: string };

const INK = "#161616";
const WHITE = "#ffffff";

export const FIELDS: Record<Exclude<WrappedCardKind, "superpower">, Field> = {
  // Ink: every avatar colour (blue and sky included) stays visible on it.
  intro: { field: INK, ink: WHITE, soft: "rgb(255 255 255 / 0.78)" },
  numbers: { field: "#FFC40D", ink: INK, soft: "rgb(22 22 22 / 0.74)" },
  kryptonite: { field: "#9A62C8", ink: WHITE, soft: "rgb(255 255 255 / 0.86)" },
  blooper: { field: "#C3CBF6", ink: INK, soft: "rgb(22 22 22 / 0.72)" },
  telepathy: { field: "#B2DDF6", ink: INK, soft: "rgb(22 22 22 / 0.74)" },
  awards: { field: "#FF6FB5", ink: INK, soft: "rgb(22 22 22 / 0.76)" },
  titles: { field: "#FAFAFA", ink: INK, soft: "#5E5853" },
  photo: { field: "#F8F4F2", ink: INK, soft: "#5E5853" },
};

export function fieldOf(card: WrappedCard): Field {
  if (card.kind === "superpower") {
    const topic = TOPIC_META[card.topicId];
    const onDark = topic.on === WHITE || topic.on === "#FFFFFF";
    return { field: topic.color, ink: topic.on, soft: onDark ? "rgb(255 255 255 / 0.86)" : "rgb(22 22 22 / 0.76)" };
  }
  return FIELDS[card.kind];
}

export function fieldStyle(field: Field): CSSProperties {
  return { "--w-field": field.field, "--w-ink": field.ink, "--w-soft": field.soft } as CSSProperties;
}

// ------------------------------------------------------------------ atoms

const number = new Intl.NumberFormat("en-GB");
const clock = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" });
const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" });

export const nameOf = (person: WrappedPerson, fallback = "Someone") => person.name ?? fallback;
const firstName = (person: WrappedPerson, fallback: string) => person.name?.split(/\s+/)[0] ?? fallback;

const TOPIC_LABEL: Record<TopicId, string> = { variables: "Variables", conditionals: "Conditionals", loops: "Loops" };

function Avatar({ person, mood = "calm", className = "size-16" }: { person: WrappedPerson; mood?: Mood; className?: string }) {
  return (
    <Character
      shape={person.avatar.shape}
      color={person.avatar.color}
      mood={mood}
      className={className}
      label={person.name ?? undefined}
    />
  );
}

/** Staggered text entrance (wrapped.css .w-in). */
function In({ d = 0, className = "", children, as: Tag = "div" }: { d?: number; className?: string; children: ReactNode; as?: "div" | "p" | "h2" | "span" }) {
  return (
    <Tag className={`w-in ${className}`} style={{ "--d": d } as CSSProperties}>
      {children}
    </Tag>
  );
}

function TopicTile({ topic, className = "size-12 rounded-[14px]" }: { topic: TopicId; className?: string }) {
  return (
    <span className={`relative isolate inline-block shrink-0 overflow-hidden ${className}`} aria-hidden="true">
      <TopicArt topic={topic} sizes="96px" glyphClass="w-[52%]" />
    </span>
  );
}

function TopicChips({ topics, tone = "dark" }: { topics: TopicId[]; tone?: "dark" | "light" }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {topics.map((topic) => (
        <li
          key={topic}
          className={`flex h-11 items-center gap-2.5 rounded-full pr-4 pl-1.5 text-[clamp(15px,1.25vw,19px)] font-semibold ${
            tone === "dark" ? "bg-white/16 text-white" : "bg-white text-ink shadow-soft"
          }`}
        >
          <TopicTile topic={topic} className="size-8 rounded-full" />
          {TOPIC_LABEL[topic]}
        </li>
      ))}
    </ul>
  );
}

/** Counts up to `value` once, from an already-visible 0 (instant under reduced motion). */
function CountUp({ value, duration = 1400, delay = 350 }: { value: number; duration?: number; delay?: number }) {
  // Rendered on the client only (the Wrapped loads after the page), so the
  // reduced-motion check can decide the first frame.
  const [animate] = useState(
    () => typeof window !== "undefined" && value > 0 && !document.hidden && !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [shown, setShown] = useState(animate ? 0 : value);
  const ran = useRef(false);
  useEffect(() => {
    if (ran.current || !animate) return;
    ran.current = true;
    let frame = 0;
    const startAt = performance.now() + delay;
    const tick = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - startAt) / duration));
      setShown(Math.round(value * (1 - Math.pow(1 - t, 4))));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [animate, value, duration, delay]);
  return <span className="tabular-nums">{number.format(shown)}</span>;
}

const display = "font-[620] tracking-[-0.045em] leading-[0.95] text-balance";
const huge = `${display} text-[clamp(56px,min(9vw,15vh),168px)]`;
const big = `${display} text-[clamp(40px,min(6vw,10.5vh),112px)]`;
const lead = "text-[clamp(20px,min(2.1vw,3.6vh),36px)] leading-[1.25] font-medium tracking-[-0.015em] text-pretty";
const small = "text-[clamp(14px,1.15vw,18px)] leading-[1.4] font-medium";

// ------------------------------------------------------------------ cards

export function CardView({ card }: { card: WrappedCard }) {
  switch (card.kind) {
    case "intro":
      return <IntroCard card={card} />;
    case "numbers":
      return <NumbersCard card={card} />;
    case "kryptonite":
      return <KryptoniteCard card={card} />;
    case "blooper":
      return <BlooperCard card={card} />;
    case "telepathy":
      return <TelepathyCard card={card} />;
    case "awards":
      return <AwardsCard card={card} />;
    case "titles":
      return <TitlesCard card={card} />;
    case "superpower":
      return <SuperpowerCard card={card} />;
    case "photo":
      return <PhotoCard card={card} />;
  }
}

/** Gentle scatter for the cast: deterministic per index. */
const tilt = (i: number) => ((i * 37) % 21) - 10;

function IntroCard({ card }: { card: Extract<WrappedCard, { kind: "intro" }> }) {
  const count = card.people.length;
  const size = count > 24 ? "size-[clamp(44px,5vw,76px)]" : count > 12 ? "size-[clamp(52px,6vw,92px)]" : "size-[clamp(64px,8vw,128px)]";
  return (
    <div className="grid flex-1 grid-cols-1 items-center gap-[4vw] lg:grid-cols-[1.05fr_1fr]">
      <div>
        {/* The class name can be long ("Demo class · 1st Bachillerato"): it gets
            its own quieter line so the statement never breaks in odd places. */}
        <In as="h2" className={big}>
          <span className="mb-[2.4vh] block max-w-[24ch] text-[0.36em] leading-[1.15] font-semibold tracking-[-0.02em] text-[var(--w-soft)]">
            {card.className}
          </span>
          <span className="block">This was</span>
          <span className="block">your session.</span>
        </In>
        <In d={140} className="mt-[4vh] flex flex-wrap items-center gap-4">
          <TopicChips topics={card.topics} />
          <span className={`${small} text-[var(--w-soft)]`}>
            {count === 1 ? "1 of you" : `${count} of you`} built, broke and fixed things today.
          </span>
        </In>
      </div>
      <ul aria-label="Everyone in this session" className="flex flex-wrap content-center justify-center gap-[clamp(6px,0.8vw,14px)]">
        {card.people.map((person, i) => (
          <li key={person.ref} className="w-drop" style={{ "--d": i * 45, "--r": `${tilt(i)}deg` } as CSSProperties}>
            <Avatar person={person} mood={i % 5 === 2 ? "attentive" : i % 7 === 3 ? "solved" : "calm"} className={size} />
          </li>
        ))}
      </ul>
    </div>
  );
}

const BRICK_COLOURS = ["#19A7FF", "#FF6FB5", "#9A62C8", "#FF7A00", "#5E5853"];

function NumbersCard({ card }: { card: Extract<WrappedCard, { kind: "numbers" }> }) {
  // The tower fills the field's height: the comparison should look tall.
  const bricks = Math.min(26, Math.max(10, Math.round(Math.sqrt(card.blocks) * 0.9)));
  const height = card.stack.meters >= 10 ? card.stack.meters.toFixed(1) : card.stack.meters.toFixed(2);
  return (
    <div className="grid flex-1 grid-cols-1 items-end gap-[4vw] lg:grid-cols-[1fr_auto]">
      <div className="self-center">
        <In as="h2" className={huge}>
          <CountUp value={card.blocks} />
          <span className="block text-[0.42em] leading-[1.05] tracking-[-0.035em]">blocks placed, together.</span>
        </In>
        <In as="p" d={120} className={`${lead} mt-[3vh] max-w-[34ch] text-[var(--w-soft)]`}>
          Stacked like toy bricks, that&apos;s {height} m:{" "}
          <span className="font-semibold text-[var(--w-ink)]">
            {card.stack.taller ? `taller than ${card.stack.comparedTo}` : `almost ${card.stack.comparedTo}`}
          </span>
          .
        </In>
        <In d={220} className="mt-[5vh] grid max-w-[880px] grid-cols-3 gap-[2vw] border-t-2 border-[var(--w-ink)] pt-[2.4vh]">
          <Stat value={card.minutes} label={card.minutes === 1 ? "minute" : "minutes"} />
          <Stat value={card.attempts} label={card.attempts === 1 ? "check" : "checks"} />
          <Stat value={card.linesTyped} label="lines of code typed" highlight />
        </In>
        <In as="p" d={320} className={`${small} mt-[3vh] max-w-[60ch] text-[var(--w-soft)]`}>
          {card.notYet > 0 ? `Codey said “not yet” ${number.format(card.notYet)} times and ${number.format(card.solved)} problems got solved anyway. ` : ""}
          {card.quip}
        </In>
      </div>
      <div aria-hidden="true" className="hidden h-full flex-col-reverse items-center justify-start gap-[3px] self-end pb-1 lg:flex">
        {Array.from({ length: bricks }, (_, i) => (
          <span
            key={i}
            className="w-brick block h-[clamp(12px,2.35vh,24px)] rounded-[7px]"
            style={{
              "--d": i * 55,
              width: `clamp(64px, ${7 + ((i * 13) % 4)}vw, 150px)`,
              background: BRICK_COLOURS[i % BRICK_COLOURS.length],
              transform: `translateX(${((i * 29) % 13) - 6}px)`,
            } as CSSProperties}
          />
        ))}
      </div>
    </div>
  );
}

function Stat({ value, label, highlight = false }: { value: number; label: string; highlight?: boolean }) {
  return (
    <p>
      <span className={`block text-[clamp(36px,min(4.6vw,8vh),84px)] leading-none font-[620] tracking-[-0.04em] ${highlight ? "underline decoration-[0.08em] underline-offset-[0.12em]" : ""}`}>
        <CountUp value={value} duration={1100} delay={500} />
      </span>
      <span className={`${small} mt-2 block text-[var(--w-soft)]`}>{label}</span>
    </p>
  );
}

function KryptoniteCard({ card }: { card: Extract<WrappedCard, { kind: "kryptonite" }> }) {
  return (
    <div className="grid flex-1 grid-cols-1 items-center gap-[4vw] lg:grid-cols-[1fr_auto]">
      <div>
        <In as="p" className="text-[clamp(56px,min(8vw,13vh),150px)] leading-none font-[620] tracking-[-0.045em]">
          <CountUp value={card.studentCount} duration={900} />
          <span className="text-[0.4em] tracking-[-0.03em] text-[var(--w-soft)]"> of {card.participants} students</span>
        </In>
        <In as="h2" d={120} className={`${big} mt-[3vh] max-w-[16ch]`}>
          {card.headline}
        </In>
        <In as="p" d={240} className={`${lead} mt-[3.4vh] max-w-[44ch] text-[var(--w-soft)]`}>
          {card.line}
        </In>
      </div>
      <div aria-hidden="true" className="relative hidden lg:block">
        <span className="w-hop block" style={{ "--d": 200 } as CSSProperties}>
          <Character shape="hexagon" color="#0B63F3" mood="confused" className="size-[min(30vw,46vh)] rotate-[8deg]" />
        </span>
        <span className="w-hop absolute -bottom-[2vh] -left-[6vw] block" style={{ "--d": 420 } as CSSProperties}>
          <Character shape="flower" color="#FF6FB5" mood="worried" className="size-[min(12vw,18vh)] -rotate-[10deg]" />
        </span>
        <span className="w-hop absolute -top-[4vh] -right-[2vw] block" style={{ "--d": 560 } as CSSProperties}>
          <Character shape="circle" color="#FFC40D" mood="confused" className="size-[min(9vw,14vh)] rotate-[14deg]" />
        </span>
      </div>
    </div>
  );
}

function BlooperCard({ card }: { card: Extract<WrappedCard, { kind: "blooper" }> }) {
  const topic = TOPIC_META[card.topicId];
  return (
    <div className="grid flex-1 grid-cols-1 items-center gap-[5vw] lg:grid-cols-[1fr_1fr]">
      <div>
        <In as="h2" className={big}>
          Blooper of the day
        </In>
        <In as="p" d={140} className={`mt-[3.4vh] max-w-[20ch] text-[clamp(28px,min(3.4vw,6vh),60px)] leading-[1.1] font-semibold tracking-[-0.03em] text-pretty`}>
          “{card.comment}”
        </In>
        <In as="p" d={240} className={`${small} mt-[3vh] text-[var(--w-soft)]`}>
          Anonymous, as always. Its author knows, and that&apos;s enough.
        </In>
      </div>
      <div className="relative">
      <span aria-hidden="true" className="w-hop absolute -top-[13vh] right-[6%] block" style={{ "--d": 700 } as CSSProperties}>
        <Character shape="circle" color="#FFC40D" mood="worried" className="size-[min(10vw,16vh)] rotate-[8deg]" />
      </span>
      <figure className="w-land relative rounded-[24px] border border-line bg-white p-[clamp(18px,2.2vw,36px)] text-ink shadow-[0_2px_4px_rgb(22_22_22/0.06),0_40px_80px_-24px_rgb(22_22_22/0.35)]">
        <figcaption className="mb-[2vh] flex items-center gap-2.5 text-[clamp(13px,1vw,16px)] font-semibold">
          <TopicTile topic={card.topicId} className="size-7 rounded-[8px]" />
          {card.problemTitle}
          <span className="ml-auto rounded-full px-3 py-1 text-[12px] font-semibold" style={{ background: topic.soft, color: topic.ink }}>
            Not quite
          </span>
        </figcaption>
        <pre className="overflow-hidden font-mono text-[clamp(17px,min(1.7vw,3vh),28px)] leading-[1.65]">
          {card.lines.map((line, i) => (
            <div key={i} className="flex gap-[1.4vw]">
              <span className="w-[2ch] shrink-0 text-right text-ink-faint select-none">{i + 1}</span>
              <code className="whitespace-pre">{line}</code>
            </div>
          ))}
        </pre>
      </figure>
      </div>
    </div>
  );
}

function TelepathyCard({ card }: { card: Extract<WrappedCard, { kind: "telepathy" }> }) {
  const [a, b] = card.pair;
  const gap = card.gapSeconds < 60 ? `${card.gapSeconds} seconds` : `${Math.round(card.gapSeconds / 60)} minutes`;
  const names = a.name && b.name ? `${firstName(a, "")} and ${firstName(b, "")}` : "Two of you";
  return (
    <div className="grid flex-1 grid-cols-1 items-center gap-[4vw] lg:grid-cols-[1.05fr_1fr]">
      <div>
        <In as="h2" className={big}>
          {names}
        </In>
        <In as="p" d={120} className={`${lead} mt-[3vh] max-w-[26ch]`}>
          built the exact same wrong program, {card.gapSeconds === 0 ? "in the same minute" : `${gap} apart`}. Separately.
        </In>
        <In as="p" d={220} className={`mt-[3vh] text-[clamp(26px,min(3vw,5vh),52px)] leading-[1.1] font-semibold tracking-[-0.03em]`}>
          Coincidence?
        </In>
        <In d={320} className={`${small} mt-[4vh] max-w-[52ch] space-y-1.5 text-[var(--w-soft)]`}>
          <p>
            {card.problemTitle} · {clock.format(new Date(card.at))}
            {card.others > 0 ? ` · ${card.others} more of you built it too` : ""}
          </p>
          <p>{card.quip}</p>
        </In>
      </div>
      <div aria-hidden="true" className="relative mx-auto flex w-full max-w-[640px] items-end justify-between">
        <span className="w-spark absolute top-[6%] left-1/2 -translate-x-1/2">
          <svg viewBox="0 0 32 32" className="size-[clamp(28px,3vw,48px)]">
            <path d="M16 2c1.2 7.6 6.4 12.8 14 14-7.6 1.2-12.8 6.4-14 14-1.2-7.6-6.4-12.8-14-14 7.6-1.2 12.8-6.4 14-14Z" fill="#FFC40D" stroke="#161616" strokeWidth="2" strokeLinejoin="round" />
          </svg>
        </span>
        <TwinPerson person={a} side="left" silhouette={card.silhouette} />
        <TwinPerson person={b} side="right" silhouette={card.silhouette} />
      </div>
    </div>
  );
}

function TwinPerson({ person, side, silhouette }: { person: WrappedPerson; side: "left" | "right"; silhouette: { indent: number; length: number }[] }) {
  const longest = Math.max(...silhouette.map((l) => l.length), 1);
  return (
    <div className={`${side === "left" ? "w-meet-left" : "w-meet-right"} flex w-[44%] flex-col items-center gap-[2vh]`}>
      <div className="w-full rounded-[18px] bg-white p-[clamp(10px,1.2vw,18px)] shadow-[0_2px_4px_rgb(22_22_22/0.06),0_24px_48px_-18px_rgb(22_22_22/0.35)]">
        {silhouette.map((line, i) => (
          <span
            key={i}
            className="mb-[6px] block h-[clamp(8px,1.3vh,13px)] rounded-full last:mb-0"
            style={{
              marginLeft: `${line.indent * 12}%`,
              width: `${Math.max(14, (line.length / longest) * (100 - line.indent * 12))}%`,
              background: BRICK_COLOURS[i % BRICK_COLOURS.length],
            }}
          />
        ))}
      </div>
      <Avatar person={person} mood="solved" className={`size-[clamp(88px,min(11vw,18vh),190px)] ${side === "left" ? "rotate-[6deg]" : "-rotate-[6deg]"}`} />
    </div>
  );
}

// --- awards

const AWARD_NAME: Record<AwardKind, string> = {
  speedrunner: "Speedrunner",
  last_second_hero: "Last-Second Hero",
  never_gives_up: "Never Gives Up",
  comeback_kid: "Comeback Kid",
  lone_wolf: "Lone Wolf",
};

const AWARD_TONE: Record<AwardKind, string> = {
  speedrunner: "#FFC40D",
  last_second_hero: "#19A7FF",
  never_gives_up: "#B48ADB",
  comeback_kid: "#FF7A00",
  lone_wolf: "#FFA6D5",
};

/** One stroke icon per award (16px grid, 1.6 stroke, like visuals.tsx). */
function AwardIcon({ kind, className = "size-6" }: { kind: AwardKind; className?: string }) {
  const paths: Record<AwardKind, ReactNode> = {
    speedrunner: <path d="M9 1.8 3.5 9h4l-1 5.2L12.5 7h-4Z" />,
    last_second_hero: (
      <>
        <path d="M4 11.5V7.2a4 4 0 0 1 8 0v4.3l1.2 1.3H2.8Z" />
        <path d="M6.6 14.2a1.5 1.5 0 0 0 2.8 0M8 1.8v1.4" />
      </>
    ),
    never_gives_up: (
      <>
        <path d="M2.5 7a5 5 0 0 1 9-3l1 1M13.5 9a5 5 0 0 1-9 3l-1-1" />
        <path d="M12.8 1.8V5H9.6M3.2 14.2V11h3.2" />
      </>
    ),
    comeback_kid: <path d="M2 12.5 6 8.5l2.5 2.5L14 5.5M10.5 5.5H14V9" />,
    lone_wolf: <path d="M13 9.6A5.6 5.6 0 1 1 6.4 3a4.6 4.6 0 0 0 6.6 6.6Z" />,
  };
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={className}>
      {paths[kind]}
    </svg>
  );
}

function AwardsCard({ card }: { card: Extract<WrappedCard, { kind: "awards" }> }) {
  return (
    <div className="flex flex-1 flex-col justify-center">
      <In as="h2" className={big}>
        And the awards go to…
      </In>
      <ul className="mt-[5vh] grid grid-cols-1 gap-[clamp(12px,1.4vw,24px)] sm:grid-cols-2 lg:grid-cols-[repeat(auto-fit,minmax(200px,1fr))]">
        {card.awards.map((award, i) => (
          <li
            key={award.kind}
            className="w-slap flex flex-col rounded-[24px] bg-white p-[clamp(16px,1.6vw,26px)] text-ink shadow-[0_2px_4px_rgb(22_22_22/0.06),0_28px_56px_-22px_rgb(22_22_22/0.4)]"
            style={{ "--d": 220 + i * 170, "--r": `${[-3, 2, -1.5, 3, -2.5][i % 5]}deg` } as CSSProperties}
          >
            <div className="relative mx-auto">
              <Avatar person={award.person} mood="solved" className="size-[clamp(80px,min(8vw,14vh),136px)]" />
              {/* The award as a DESIGN.md sticker: tilted pill, mono uppercase, stroke icon. */}
              <span
                className="absolute -bottom-[10%] left-1/2 flex w-max items-center gap-1.5 rounded-full border-2 border-ink px-3 py-1 font-mono text-[clamp(11px,0.85vw,14px)] font-semibold tracking-[0.04em] text-ink uppercase shadow-[0_2px_4px_rgb(22_22_22/0.08),0_10px_20px_-10px_rgb(22_22_22/0.35)]"
                style={{ background: AWARD_TONE[award.kind], transform: `translateX(-50%) rotate(${[-6, 5, -4, 6, -5][i % 5]}deg)` }}
              >
                <AwardIcon kind={award.kind} className="size-[1.2em]" />
                {AWARD_NAME[award.kind]}
              </span>
            </div>
            <p className="mt-[3.4vh] text-center text-[clamp(18px,1.6vw,26px)] leading-[1.1] font-[650] tracking-[-0.02em]">{nameOf(award.person, "A classmate")}</p>
            <p className="mt-auto pt-[1.2vh] text-center text-[clamp(13px,1vw,16px)] leading-[1.4] text-ink-soft">{award.detail}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

// --- titles wall

function TitlesCard({ card }: { card: Extract<WrappedCard, { kind: "titles" }> }) {
  const n = card.entries.length;
  const columns = n <= 4 ? n : n <= 9 ? 3 : n <= 16 ? 4 : n <= 25 ? 5 : 6;
  const dense = n > 20;
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-2">
        <In as="h2" className={`${display} text-[clamp(36px,min(4.6vw,8vh),84px)]`}>
          Everyone gets a title
        </In>
        <In as="p" d={100} className={`${small} text-[var(--w-soft)]`}>
          Find yourself.
        </In>
      </div>
      <ul
        className="mt-[3vh] grid min-h-0 flex-1 auto-rows-fr gap-[clamp(6px,0.8vw,12px)]"
        style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
      >
        {card.entries.map((entry, i) => (
          <li
            key={entry.person.ref}
            className={`w-tile flex min-h-0 items-center gap-[clamp(8px,0.9vw,14px)] rounded-[18px] border px-[clamp(10px,1vw,16px)] ${
              entry.person.you ? "border-ink bg-ink text-white" : "border-line bg-white text-ink shadow-soft"
            }`}
            style={{ "--d": i * 40 } as CSSProperties}
          >
            <Avatar person={entry.person} mood={i % 4 === 1 ? "solved" : "calm"} className={`${dense ? "size-[clamp(34px,min(3.2vw,5.4vh),56px)]" : "size-[clamp(42px,min(4vw,7vh),72px)]"} shrink-0`} />
            <span className="min-w-0">
              <span className={`block truncate text-[clamp(12px,min(1vw,1.8vh),16px)] font-medium ${entry.person.you ? "text-white/75" : "text-ink-soft"}`}>
                {entry.person.you ? "You" : nameOf(entry.person, "")}
              </span>
              <span className={`block text-[clamp(15px,min(1.45vw,2.6vh),24px)] leading-[1.1] font-[650] tracking-[-0.02em] text-balance`}>
                {entry.title}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function SuperpowerCard({ card }: { card: Extract<WrappedCard, { kind: "superpower" }> }) {
  return (
    <div className="grid flex-1 grid-cols-1 items-center gap-[4vw] lg:grid-cols-[1.2fr_1fr]">
      <div>
        <In as="h2" className={huge}>
          <span className="block text-[0.42em] leading-[1.05] tracking-[-0.035em]">You&apos;ve mastered</span>
          {TOPIC_LABEL[card.topicId]}.
        </In>
        <In as="p" d={180} className="mt-[4vh] flex flex-wrap items-baseline gap-x-4">
          <span className="text-[clamp(52px,min(7vw,12vh),130px)] leading-none font-[620] tracking-[-0.045em]">
            <CountUp value={card.accuracyPct} />%
          </span>
          <span className={`${lead} max-w-[22ch] text-[var(--w-soft)]`}>of your blocks and explained lines ended up right.</span>
        </In>
        {card.bestProblem && (
          <In as="p" d={260} className={`${small} mt-[3vh] text-[var(--w-soft)]`}>
            Best of the day: {card.bestProblem.title}, solved by {card.bestProblem.solved} of the {card.bestProblem.attempted} who tried it.
          </In>
        )}
        <In as="p" d={340} className={`${lead} mt-[3vh] max-w-[34ch] font-semibold`}>
          {card.line}
        </In>
      </div>
      <div aria-hidden="true" className="relative mx-auto hidden aspect-square w-[min(34vw,56vh)] lg:block">
        <span className="w-hop absolute inset-0 isolate overflow-hidden rounded-[32%] shadow-[0_2px_4px_rgb(22_22_22/0.08),0_40px_80px_-30px_rgb(22_22_22/0.45)]" style={{ "--d": 120 } as CSSProperties}>
          <TopicArt topic={card.topicId} sizes="560px" glyphClass="w-[46%]" />
        </span>
        <span className="w-hop absolute -bottom-[6%] -left-[14%] block" style={{ "--d": 420 } as CSSProperties}>
          <Character shape="flower" color="#FF6FB5" mood="solved" className="size-[min(13vw,20vh)] -rotate-[8deg]" />
        </span>
        <span className="w-hop absolute -top-[7%] -right-[6%] block" style={{ "--d": 560 } as CSSProperties}>
          <Character shape="stack" color="#B48ADB" mood="solved" className="size-[min(9vw,14vh)] rotate-[10deg]" />
        </span>
      </div>
    </div>
  );
}

function PhotoCard({ card }: { card: Extract<WrappedCard, { kind: "photo" }> }) {
  const n = card.people.length;
  const size = n > 24 ? "size-[clamp(48px,min(5.4vw,9vh),92px)]" : n > 12 ? "size-[clamp(56px,min(7vw,11vh),120px)]" : "size-[clamp(72px,min(10vw,16vh),168px)]";
  return (
    <div className="flex min-h-0 flex-1 flex-col items-center justify-center text-center">
      <ul data-photo-cast aria-label="Group photo" className="flex max-w-[min(1200px,92vw)] flex-wrap items-end justify-center gap-x-[clamp(4px,0.6vw,10px)] gap-y-[clamp(6px,1.2vh,14px)]">
        {card.people.map((person, i) => (
          <li key={person.ref} className="w-hop flex flex-col items-center" style={{ "--d": i * 35 } as CSSProperties}>
            <span data-photo-avatar={i} className="block" style={{ transform: `rotate(${tilt(i) * 0.6}deg)` }}>
              <Avatar person={person} mood="solved" className={size} />
            </span>
            {person.name && (
              <span className={`mt-1 max-w-[9ch] truncate text-[clamp(11px,0.85vw,14px)] font-medium ${person.you ? "font-semibold text-ink" : "text-ink-soft"}`}>
                {person.you ? "You" : firstName(person, "")}
              </span>
            )}
          </li>
        ))}
      </ul>
      <In as="h2" d={200} className={`${big} mt-[5vh]`}>
        See you next class.
      </In>
      <In d={300} className="mt-[2.6vh] flex flex-wrap items-center justify-center gap-3">
        <span className={`${small} text-[var(--w-soft)]`}>
          {card.className} · {day.format(new Date(card.date))}
        </span>
        <TopicChips topics={card.topics} tone="light" />
      </In>
    </div>
  );
}
