"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

import type { StudentProblem } from "@/lib/contracts";

import { EASE_OUT, prefersReducedMotion } from "./motion";
import { Bulb, ChevronLeft, ChevronRight, NoteIcon, PersonIcon } from "./visuals";

/*
 * The hints of one sheet, built from the session (problem.hints: Codey's own,
 * problem.classHints: the teacher's) plus a hint the evaluation just
 * returned, so they survive reloads. The newest one is open; older ones are
 * one click away. Three voices, three looks:
 *   - Codey's hint: the ink card (DESIGN.md "Tarjeta de pista");
 *   - the teacher, to the whole class: a light lavender note;
 *   - the teacher, to this student only: solid lavender, "Just for you".
 * Hints never contain the solution (the API guards them); this file only
 * shows them.
 */

export type HintSource = "codey" | "class" | "personal";
export type HintItem = { key: string; source: HintSource; text: string; createdAt: string; sample?: boolean };

/** A hint POST /api/evaluations returned during this visit, before the session refresh lists it. */
export type LiveHint = { text: string; createdAt: string; sample: boolean };

const time = (iso: string) => {
  const t = Date.parse(iso);
  return Number.isNaN(t) ? 0 : t;
};

/** Every hint of the problem, oldest first. A live hint the session already lists appears once. */
export function buildHints(problem: StudentProblem, live: LiveHint[] = []): HintItem[] {
  const items: HintItem[] = [];
  const codey = new Set<string>();
  for (const h of problem.hints) {
    codey.add(h.text);
    items.push({ key: `codey:${h.text}`, source: "codey", text: h.text, createdAt: h.createdAt });
  }
  for (const h of live) {
    if (codey.has(h.text)) continue;
    codey.add(h.text);
    items.push({ key: `codey:${h.text}`, source: "codey", text: h.text, createdAt: h.createdAt, sample: h.sample });
  }
  for (const h of problem.classHints) {
    items.push({
      key: `teacher:${h.createdAt}:${h.text}`,
      source: h.personal ? "personal" : "class",
      text: h.text,
      createdAt: h.createdAt,
    });
  }
  return items.map((item, i) => ({ item, i })).sort((a, b) => time(a.item.createdAt) - time(b.item.createdAt) || a.i - b.i).map(({ item }) => item);
}

const VOICE: Record<HintSource, { label: string; card: string; meta: string; icon: typeof Bulb }> = {
  codey: {
    label: "Hint from Codey",
    card: "border-ink bg-ink text-white",
    meta: "text-white/70",
    icon: Bulb,
  },
  class: {
    label: "From your teacher · to the class",
    card: "border-pastel-lavender bg-[#F3F5FE] text-ink",
    meta: "text-ink-soft",
    icon: NoteIcon,
  },
  personal: {
    label: "Just for you · from your teacher",
    card: "border-[#AEB8F0] bg-pastel-lavender text-ink",
    meta: "text-ink/70",
    icon: PersonIcon,
  },
};

/** How long the "New" tag stays after a hint arrives. */
const NEW_TAG_MS = 8000;

/**
 * The hint card with its pager. Stays mounted (renders nothing without
 * hints) so it can tell a hint that arrives now from the ones it was born
 * with: only a new one animates in, takes the card and is announced.
 */
export function HintDeck({ items, className = "" }: { items: HintItem[]; className?: string }) {
  // Hints present on the first render are history, not news.
  const [known, setKnown] = useState(() => new Set(items.map((i) => i.key)));
  const card = useRef<HTMLDivElement>(null);
  /** null = follow the newest hint. */
  const [chosen, setChosen] = useState<string | null>(null);
  const [fresh, setFresh] = useState<string | null>(null);

  const arrived = [...items].reverse().find((i) => !known.has(i.key))?.key ?? null;

  useLayoutEffect(() => {
    if (!arrived) return;
    /* eslint-disable react-hooks/set-state-in-effect -- a new hint takes the card at once, before paint */
    setKnown(new Set(items.map((i) => i.key)));
    setChosen(null);
    setFresh(arrived);
    /* eslint-enable react-hooks/set-state-in-effect */
    const el = card.current;
    if (!el || prefersReducedMotion() || typeof el.animate !== "function") return;
    el.animate(
      [
        { opacity: 0, translate: "0 12px", scale: "0.97", filter: "blur(3px)" },
        { opacity: 1, translate: "0 0", scale: "1", filter: "blur(0)" },
      ],
      { duration: 520, easing: EASE_OUT },
    );
    // A slow ring once around the card: "this is new".
    el.animate(
      [{ boxShadow: "0 0 0 0 rgb(22 22 22 / 0.22)" }, { boxShadow: "0 0 0 10px rgb(22 22 22 / 0)" }],
      { duration: 1400, delay: 380, easing: EASE_OUT },
    );
  }, [arrived, items]);

  useEffect(() => {
    if (!fresh) return;
    const id = window.setTimeout(() => setFresh(null), NEW_TAG_MS);
    return () => window.clearTimeout(id);
  }, [fresh]);

  if (items.length === 0) return null;

  const found = chosen ? items.findIndex((i) => i.key === chosen) : -1;
  const index = found >= 0 ? found : items.length - 1;
  const current = items[index];
  const voice = VOICE[current.source];
  const Icon = voice.icon;
  const freshItem = fresh ? items.find((i) => i.key === fresh) : undefined;
  const go = (to: number) => {
    setFresh(null);
    setChosen(to >= items.length - 1 ? null : items[to].key);
  };

  return (
    <section aria-label="Hints" className={className}>
      <div
        ref={card}
        className={`rounded-[16px] border px-4 pt-3 pb-4 transition-[background-color,border-color,color] duration-300 ease-out ${voice.card}`}
      >
        <div className="flex min-h-7 items-center gap-2">
          <Icon className="size-4 flex-none" />
          <h3 className="min-w-0 truncate text-[13.5px] font-semibold">{voice.label}</h3>
          {fresh === current.key && (
            <span
              className={`student-pop flex-none rounded-full px-2 py-[1px] text-[11.5px] font-semibold ${
                current.source === "codey" ? "bg-white text-ink" : "bg-ink text-white"
              }`}
            >
              New
            </span>
          )}
          {current.sample && (
            <span className={`flex-none rounded-full border border-dashed px-2 py-[1px] text-[11.5px] font-medium ${voice.meta} border-current`}>
              Sample
            </span>
          )}
          {items.length > 1 && (
            <div className={`ml-auto flex flex-none items-center gap-[2px] ${voice.meta}`}>
              <PagerButton label="Earlier hint" disabled={index === 0} onClick={() => go(index - 1)} dark={current.source === "codey"}>
                <ChevronLeft className="size-[14px]" />
              </PagerButton>
              <span className="min-w-[40px] text-center text-[12.5px] font-medium tabular-nums" aria-live="polite">
                {index + 1} of {items.length}
              </span>
              <PagerButton label="Later hint" disabled={index === items.length - 1} onClick={() => go(index + 1)} dark={current.source === "codey"}>
                <ChevronRight className="size-[14px]" />
              </PagerButton>
            </div>
          )}
        </div>
        {/* Every hint sits in the same cell: the card keeps the height of the longest one, so paging never moves the layout. */}
        <div className="student-hint-body mt-2 grid max-h-[176px] overflow-y-auto overscroll-contain">
          {items.map((item, i) => (
            <p
              key={item.key}
              aria-hidden={i !== index}
              className={`col-start-1 row-start-1 text-[15px] leading-[1.5] text-pretty transition-[opacity,translate] duration-300 ease-out ${
                i === index ? "visible translate-x-0 opacity-100" : `invisible opacity-0 ${i < index ? "-translate-x-2" : "translate-x-2"}`
              } ${item.source === "codey" ? "text-white/92" : "text-ink"}`}
            >
              {item.text}
            </p>
          ))}
        </div>
      </div>
      {/* Screen readers hear a new hint once, in full. */}
      <p className="sr-only" role="status">
        {freshItem ? `New: ${VOICE[freshItem.source].label}. ${freshItem.text}` : ""}
      </p>
    </section>
  );
}

function PagerButton({
  label,
  disabled,
  onClick,
  dark,
  children,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  dark: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={`flex size-7 items-center justify-center rounded-full transition-[background-color,opacity] duration-200 disabled:cursor-default disabled:opacity-35 ${
        dark ? "enabled:hover:bg-white/15" : "enabled:hover:bg-ink/[0.07]"
      }`}
    >
      {children}
    </button>
  );
}

/**
 * The gentle "you're going wrong" signal of a blocks sheet: three pips for
 * the wrong-block streak (the API resets it after a hint). Quiet until the
 * second block in a row, then one short line. Nothing when the student has
 * hints and no streak: the deck already says it all.
 */
export function StreakMeter({ streak, threshold, hasHints }: { streak: number; threshold: number; hasHints: boolean }) {
  if (streak <= 0 && hasHints) return null;
  const close = streak >= threshold - 1;
  const text =
    streak <= 0
      ? `Stuck? After ${threshold} blocks in a row that need another look, Codey sends a hint. Never the answer.`
      : close
        ? "One more miss and Codey sends a hint."
        : `Codey sends a hint after ${threshold} blocks in a row that need another look.`;
  return (
    <div
      className={`flex items-center gap-3 rounded-[14px] px-4 py-3 transition-colors duration-300 ${
        close ? "bg-surface-sunk text-ink" : "bg-canvas-app text-ink-soft"
      }`}
    >
      <span className="flex flex-none gap-[5px]" aria-hidden="true">
        {Array.from({ length: threshold }, (_, i) => (
          <i
            key={i}
            className={`size-[7px] rounded-full transition-[background-color,box-shadow,scale] duration-300 ${
              i < streak ? "scale-110 bg-ink" : close && i === streak ? "student-pip-next bg-transparent shadow-[inset_0_0_0_1.5px_var(--color-ink)]" : "bg-line"
            }`}
          />
        ))}
      </span>
      <p className="text-[13px] leading-[1.45]" aria-live="polite">
        <span className="sr-only">{streak > 0 ? `${streak} of ${threshold} blocks in a row need another look. ` : ""}</span>
        {text}
      </p>
    </div>
  );
}
