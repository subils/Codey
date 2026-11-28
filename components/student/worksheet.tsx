"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";

import { CodeyBadge } from "@/components/brand/codey-mark";
import { TopicArt } from "@/components/brand/topic-art";
import type { StudentProblem, StudentSessionData, TopicId } from "@/lib/contracts";

import { BlocksSheet } from "./blocks-sheet";
import { ExplainSheet } from "./explain-sheet";
import { MoodAvatar, type StudentMood } from "./mood-avatar";
import { prefersReducedMotion } from "./motion";
import { SheetFrame, type SheetSignal } from "./sheet";
import { ArrowDown, ArrowRight, BlocksIcon, Bulb, Check, LinesIcon, Offline, TOPIC_META, avatarFor, topicStyle } from "./visuals";

/*
 * The worksheet (direction contract in .impeccable/surfaces/app-student.md):
 * the session cover and every problem are full-height sheets in one
 * scroll-snapping column; the next sheet's header peeks at the bottom. The
 * index rail on the left tracks the sheet in view and jumps between sheets.
 * Phones only get the cover: problems are solved on a laptop.
 *
 * Navigation: rail tabs, the cover's buttons, "Next problem" and Page
 * Up / Page Down all go through goTo(). During a programmatic scroll the rail
 * points at the destination at once (it does not flicker through the sheets
 * it passes) and nothing mounts on the way; when the column comes to rest the
 * sheet in view becomes active, its Blockly mounts and, if a button asked
 * for it, focus moves to its heading. Smooth unless reduced motion.
 */

type Session = NonNullable<StudentSessionData["session"]>;

/** Quiet time after the last scroll event that counts as "at rest" (fallback for scrollend). */
const SETTLE_MS = 140;
/** Longest a programmatic scroll may take before the sheet in view wins anyway. */
const TRAVEL_MAX_MS = 2500;

export function Worksheet({
  student,
  className,
  session,
  returning,
  preview,
  offline,
}: {
  student: StudentSessionData["student"];
  className: string;
  session: Session;
  returning: boolean;
  preview: boolean;
  offline: boolean;
}) {
  const problems = useMemo(() => [...session.problems].sort((a, b) => a.position - b.position), [session.problems]);
  const topic = TOPIC_META[session.topic.id];

  // Solved state: the server's progress plus what the student solved here.
  const [solvedHere, setSolvedHere] = useState<Set<string>>(() => new Set());
  const isSolved = useCallback((p: StudentProblem) => p.progress.solved || solvedHere.has(p.id), [solvedHere]);
  // Problems are done in order: one opens when every problem before it is solved.
  const firstOpen = problems.findIndex((p) => !isSolved(p));
  const isLocked = useCallback((i: number) => firstOpen >= 0 && i > firstOpen, [firstOpen]);
  const solvedCount = problems.filter(isSolved).length;
  const allSolved = problems.length > 0 && solvedCount === problems.length;

  const scroller = useRef<HTMLDivElement>(null);
  const sheets = useRef<(HTMLElement | null)[]>([]);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const [active, setActive] = useState(0);
  const activeRef = useRef(0);
  const [visited, setVisited] = useState<Set<number>>(() => new Set([0]));
  /** A scroll started by goTo(), until it reaches its sheet (or the student takes over). */
  const travelling = useRef<{ index: number; top: number; since: number } | null>(null);
  const focusOnArrival = useRef<number | null>(null);
  const settleTimer = useRef<number | undefined>(undefined);

  const activate = useCallback((index: number) => {
    activeRef.current = index;
    setActive(index);
  }, []);

  /** The sheet whose top is closest to the scroll position (hidden sheets skipped). */
  const nearest = useCallback(() => {
    const root = scroller.current;
    if (!root) return 0;
    let best = 0;
    let distance = Infinity;
    sheets.current.forEach((el, i) => {
      if (!el || el.offsetParent === null) return;
      const d = Math.abs(el.offsetTop - root.scrollTop);
      if (d < distance) {
        distance = d;
        best = i;
      }
    });
    return best;
  }, []);

  /** settle() itself, for its own re-check timer. */
  const settleRef = useRef<() => void>(() => {});
  const settle = useCallback(() => {
    window.clearTimeout(settleTimer.current);
    const root = scroller.current;
    const travel = travelling.current;
    // A programmatic scroll can pause between frames: it is over only at its destination.
    if (root && travel && Math.abs(root.scrollTop - travel.top) > 2 && performance.now() - travel.since < TRAVEL_MAX_MS) {
      settleTimer.current = window.setTimeout(() => settleRef.current(), SETTLE_MS);
      return;
    }
    const index = nearest();
    travelling.current = null;
    activate(index);
    setVisited((prev) => (prev.has(index) ? prev : new Set(prev).add(index)));
    if (focusOnArrival.current === index) {
      sheets.current[index]?.querySelector<HTMLElement>("[data-sheet-focus]")?.focus({ preventScroll: true });
    }
    focusOnArrival.current = null;
  }, [nearest, activate]);
  useEffect(() => {
    settleRef.current = settle;
  }, [settle]);

  // Scroll the worksheet column only (scrollIntoView would also move the page).
  const goTo = useCallback(
    (requested: number, options: { focus?: boolean; instant?: boolean } = {}) => {
      // A locked problem sends the student to the first one left to solve.
      const index = requested >= 1 && isLocked(requested - 1) ? firstOpen + 1 : requested;
      const root = scroller.current;
      const sheet = sheets.current[index];
      if (!root || !sheet || sheet.offsetParent === null) return;
      const top = sheet.offsetTop;
      travelling.current = { index, top, since: performance.now() };
      focusOnArrival.current = options.focus ? index : null;
      activate(index);
      if (Math.abs(root.scrollTop - top) < 2) {
        settle();
        return;
      }
      root.scrollTo({ top, behavior: options.instant || prefersReducedMotion() ? "instant" : "smooth" });
      window.clearTimeout(settleTimer.current);
      settleTimer.current = window.setTimeout(settle, SETTLE_MS);
    },
    [activate, settle, isLocked, firstOpen],
  );

  // At rest: scrollend where supported, a short quiet time otherwise.
  useEffect(() => {
    const root = scroller.current;
    if (!root) return;
    const onScroll = () => {
      // The rail follows the student's own scrolling live (from the geometry
      // now, never from a stale observer entry); a programmatic travel already
      // points at its destination.
      if (travelling.current === null) activate(nearest());
      window.clearTimeout(settleTimer.current);
      settleTimer.current = window.setTimeout(settle, SETTLE_MS);
    };
    // The student taking over (wheel, touch, keys) ends a programmatic travel where it is.
    const takeOver = () => {
      travelling.current = null;
    };
    root.addEventListener("scroll", onScroll, { passive: true });
    root.addEventListener("scrollend", settle);
    root.addEventListener("wheel", takeOver, { passive: true });
    root.addEventListener("touchstart", takeOver, { passive: true });
    root.addEventListener("keydown", takeOver);
    return () => {
      root.removeEventListener("scroll", onScroll);
      root.removeEventListener("scrollend", settle);
      root.removeEventListener("wheel", takeOver);
      root.removeEventListener("touchstart", takeOver);
      root.removeEventListener("keydown", takeOver);
      window.clearTimeout(settleTimer.current);
    };
  }, [settle, activate, nearest]);

  // Page Up / Page Down move one sheet, unless the student is typing or inside Blockly.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "PageDown" && event.key !== "PageUp") return;
      if (event.altKey || event.ctrlKey || event.metaKey || event.defaultPrevented) return;
      const target = event.target instanceof Element ? event.target : null;
      if (target?.closest("input, textarea, select, [contenteditable='true'], .injectionDiv, .blocklyWidgetDiv, .blocklyDropDownDiv")) return;
      const to = activeRef.current + (event.key === "PageDown" ? 1 : -1);
      if (to < 0 || to > problems.length || sheets.current[to]?.offsetParent == null) return;
      event.preventDefault();
      goTo(to, { focus: true });
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [goTo, problems.length]);

  // A student who already started lands on the first problem left to do.
  useEffect(() => {
    const started = problems.some((p) => p.progress.solved || p.progress.wrongStreak > 0 || p.progress.hintsShown > 0);
    if (!started) return;
    const next = problems.findIndex((p) => !p.progress.solved);
    if (next >= 0) goTo(next + 1, { instant: true });
    // Only on mount: later navigation belongs to the student.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Warm the Blockly chunk while the student reads the cover.
  useEffect(() => {
    const id = window.setTimeout(() => void import("./blocks-workbench"), 600);
    return () => window.clearTimeout(id);
  }, []);

  const markSolved = useCallback((id: string) => setSolvedHere((prev) => (prev.has(id) ? prev : new Set(prev).add(id))), []);

  // Live state of every sheet, for the character at the bottom of the rail.
  const [signals, setSignals] = useState<Record<string, SheetSignal>>({});
  const report = useCallback(
    (id: string, signal: SheetSignal) => setSignals((prev) => (prev[id] === signal ? prev : { ...prev, [id]: signal })),
    [],
  );
  const current = active > 0 ? problems[active - 1] : undefined;
  const signal: SheetSignal | undefined = current ? (signals[current.id] ?? (isSolved(current) ? "solved" : "calm")) : undefined;
  const mood: StudentMood = !signal
    ? allSolved
      ? "celebrate"
      : "calm"
    : signal === "solved"
      ? allSolved
        ? "celebrate"
        : "happy"
      : signal;

  const avatar = avatarFor(student.name);

  // Hints the student has not seen yet: one that arrives (a teacher note with
  // the session refresh) on a sheet out of view marks its rail tab.
  const hintCount = (p: StudentProblem) => p.hints.length + p.classHints.length;
  const [seenHints, setSeenHints] = useState<Record<string, number>>(() =>
    Object.fromEntries(problems.map((p) => [p.id, hintCount(p)])),
  );
  useEffect(() => {
    if (!current) return;
    const count = current.hints.length + current.classHints.length;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the sheet in view marks its hints as seen
    setSeenHints((prev) => (prev[current.id] === count ? prev : { ...prev, [current.id]: count }));
  }, [current]);
  const unseen = (p: StudentProblem) => p !== current && hintCount(p) > (seenHints[p.id] ?? 0);

  // Arrow keys move between rail tabs (Enter or Space opens the sheet).
  const onRailKey = (event: ReactKeyboardEvent<HTMLOListElement>) => {
    const keys = ["ArrowDown", "ArrowUp", "Home", "End"];
    if (!keys.includes(event.key)) return;
    const from = tabs.current.findIndex((t) => t === document.activeElement);
    if (from < 0) return;
    event.preventDefault();
    const last = problems.length;
    const to = event.key === "Home" ? 0 : event.key === "End" ? last : Math.min(last, Math.max(0, from + (event.key === "ArrowDown" ? 1 : -1)));
    tabs.current[to]?.focus();
  };

  return (
    <div className="student-worksheet flex h-dvh bg-canvas-app" style={topicStyle(session.topic.id)}>
      {/* Index rail */}
      <nav aria-label="Problems" className="hidden w-[96px] flex-none flex-col items-center border-r border-line bg-surface py-5 md:flex">
        <Link href="/" aria-label="Codey home" className="mb-6 rounded-full">
          <CodeyBadge className="size-11" />
        </Link>
        <ol className="flex flex-col items-center gap-[10px]" onKeyDown={onRailKey}>
          <li>
            <RailTab
              ref={(el) => {
                tabs.current[0] = el;
              }}
              active={active === 0}
              onClick={() => goTo(0)}
              label={`Today's session: ${topic.label}`}
            >
              <TopicTile topic={session.topic.id} className="size-[24px] rounded-[7px]" />
              <small>session</small>
            </RailTab>
          </li>
          {problems.map((p, i) => (
            <li key={p.id}>
              <RailTab
                ref={(el) => {
                  tabs.current[i + 1] = el;
                }}
                active={active === i + 1}
                solved={isSolved(p)}
                fresh={unseen(p)}
                locked={isLocked(i)}
                onClick={() => goTo(i + 1)}
                label={`Problem ${i + 1}: ${p.title}${isSolved(p) ? ", solved" : ""}${isLocked(i) ? `, locked until you solve problem ${firstOpen + 1}` : ""}${unseen(p) ? ", new hint" : ""}`}
              >
                <span className="text-[20px] leading-none font-semibold tabular-nums">{i + 1}</span>
                {isLocked(i) ? <LockIcon className="size-[13px]" /> : <small>{p.type === "blocks" ? "blocks" : "explain"}</small>}
              </RailTab>
            </li>
          ))}
        </ol>
        <div className="mt-auto pt-4">
          <MoodAvatar shape={avatar.shape} color={avatar.color} mood={mood} name={student.name} className="size-12" />
        </div>
      </nav>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-[72px] flex-none items-center gap-3 px-4 sm:px-8">
          <Link href="/" aria-label="Codey home" className="rounded-full md:hidden">
            <CodeyBadge className="size-10" />
          </Link>
          <span className="flex h-[30px] items-center gap-2 rounded-[10px] border border-line bg-surface pr-3 pl-[6px] text-[14px] font-medium text-ink-soft">
            <TopicTile topic={session.topic.id} className="size-[20px] rounded-[6px]" />
            {topic.label}
          </span>
          <span className="hidden truncate text-[14px] text-ink-soft sm:block">{className}</span>
          <div className="ml-auto flex items-center gap-4 text-[14px] text-ink-soft">
            {offline && (
              <span className="hidden items-center gap-[6px] font-medium text-ink lg:flex">
                <Offline className="size-4" /> Offline
              </span>
            )}
            <span className="tabular-nums">
              <span className="font-semibold text-ink">{solvedCount}</span> of {problems.length} solved
            </span>
            <span className="hidden items-center gap-2 font-medium text-ink sm:flex md:hidden lg:flex">{student.name}</span>
          </div>
        </header>

        <div
          ref={scroller}
          className="student-scroller relative flex-1 overflow-y-auto px-4 pb-6 sm:px-8 md:snap-y md:snap-mandatory md:pb-[58px]"
        >
          <CoverSheet
            ref={(el) => {
              sheets.current[0] = el;
            }}
            student={student.name}
            className={className}
            session={session}
            problems={problems}
            isSolved={isSolved}
            isLocked={isLocked}
            returning={returning}
            onOpen={(i) => goTo(i + 1, { focus: true })}
          />
          {problems.map((p, i) => {
            const next = i + 1 < problems.length ? () => goTo(i + 2, { focus: true }) : () => goTo(0, { focus: true });
            const common = {
              number: i + 1,
              problem: p,
              topic: session.topic.id,
              studentId: student.id,
              preview,
              offline,
              solved: isSolved(p),
              hasNext: i + 1 < problems.length,
              onSolved: () => markSolved(p.id),
              onNext: next,
              onSignal: report,
            };
            return (
              <SheetFrame
                key={p.id}
                index={i + 1}
                ref={(el) => {
                  sheets.current[i + 1] = el;
                }}
                className="hidden md:flex"
              >
                <LockedFrame
                  locked={isLocked(i)}
                  unlockAt={firstOpen + 1}
                  onGo={() => goTo(firstOpen + 1, { focus: true })}
                >
                  {p.type === "blocks" ? (
                    <BlocksSheet {...common} problem={p} mounted={visited.has(i + 1)} />
                  ) : (
                    <ExplainSheet {...common} problem={p} />
                  )}
                </LockedFrame>
              </SheetFrame>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/** The topic's painted tile (shared artwork, components/brand/topic-art.tsx), small. */
function TopicTile({ topic, className }: { topic: TopicId; className: string }) {
  return (
    <span aria-hidden="true" className={`relative isolate block flex-none overflow-hidden ${className}`}>
      <TopicArt topic={topic} sizes="48px" glyphClass="w-[62%]" />
    </span>
  );
}

function RailTab({
  ref,
  children,
  active,
  solved,
  fresh,
  locked = false,
  onClick,
  label,
}: {
  ref: (el: HTMLButtonElement | null) => void;
  children: React.ReactNode;
  active: boolean;
  solved?: boolean;
  /** An earlier problem is still unsolved: greyed out, not clickable. */
  locked?: boolean;
  /** A hint arrived on this problem while it was out of view. */
  fresh?: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      ref={ref}
      type="button"
      onClick={onClick}
      disabled={locked}
      aria-label={label}
      aria-current={active ? "step" : undefined}
      className={`relative flex h-16 w-14 flex-col items-center justify-center gap-[5px] rounded-[16px] border text-ink-soft transition-[background-color,border-color,color,box-shadow,opacity] duration-300 ease-out [&_small]:text-[11px] [&_small]:leading-none [&_small]:font-medium [&_small]:transition-colors [&_small]:duration-300 ${
        locked
          ? "cursor-not-allowed border-dashed border-line bg-surface-sunk text-ink-faint [&_small]:text-ink-faint"
          : active
            ? "border-[var(--topic)] bg-[var(--topic)] text-[var(--topic-on)] shadow-[0_12px_24px_-12px_rgb(22_22_22/0.35)] [&_small]:text-[var(--topic-on)]"
            : "border-line bg-surface hover:border-[#D9D2CD] hover:text-ink [&_small]:text-ink-faint"
      }`}
    >
      {children}
      {fresh && !solved && (
        <span className="student-pop absolute -top-[6px] -left-[6px] flex size-5 items-center justify-center rounded-full bg-ink text-white ring-2 ring-surface">
          <Bulb className="size-3" />
        </span>
      )}
      {solved && (
        <span className="student-pop absolute -top-[6px] -right-[6px] flex size-5 items-center justify-center rounded-full bg-heat-right text-white ring-2 ring-surface">
          <Check className="size-3" />
        </span>
      )}
    </button>
  );
}

// -------------------------------------------------------------- the cover

type CoverProps = {
  ref: (el: HTMLElement | null) => void;
  student: string;
  className: string;
  session: Session;
  problems: StudentProblem[];
  isSolved: (p: StudentProblem) => boolean;
  isLocked: (index: number) => boolean;
  returning: boolean;
  onOpen: (index: number) => void;
};

/**
 * The session cover, like a page in a notebook: a band of the topic's
 * painted texture, the topic tile overlapping it, the title and one line,
 * then straight to the problem list.
 */
function CoverSheet({ ref, student, className, session, problems, isSolved, isLocked, returning, onOpen }: CoverProps) {
  const topic = TOPIC_META[session.topic.id];
  const firstOpen = problems.findIndex((p) => !isSolved(p));
  const allDone = firstOpen === -1;
  // "Ana M." already ends the sentence.
  const greeting = `${returning ? "Welcome back" : "Hi"}, ${student}${/[.!?]$/.test(student) ? "" : "."}`;

  return (
    <SheetFrame index={0} ref={ref} className="flex">
      <div aria-hidden="true" className="relative isolate h-[clamp(72px,11dvh,112px)] flex-none overflow-hidden">
        <TopicArt topic={session.topic.id} sizes="(min-width: 768px) 1400px, 100vw" glyphClass="hidden" />
      </div>
      {/* One centred reading column, like a notebook page. */}
      <div className="mx-auto flex min-h-0 w-full max-w-[1000px] flex-1 flex-col px-5 pb-6 sm:px-10 sm:pb-8">
        <div className="relative isolate -mt-[40px] size-[80px] flex-none overflow-hidden rounded-[22px] shadow-[0_0_0_4px_var(--color-surface),0_12px_24px_-12px_rgb(22_22_22/0.3)] sm:-mt-[48px] sm:size-[96px] sm:rounded-[24px]">
          <TopicArt topic={session.topic.id} sizes="96px" glyphClass="w-[54%]" />
        </div>

        <div className="mt-4 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
          <div className="min-w-0">
            <h1
              tabIndex={-1}
              data-sheet-focus
              className="text-[clamp(2rem,3.2vw,2.75rem)] leading-[1.02] font-semibold tracking-[-0.035em] outline-none"
            >
              {topic.label}
            </h1>
            <p className="mt-2 max-w-[62ch] text-[16px] leading-[1.5] text-ink-soft text-pretty">
              <span className="font-medium text-ink">{greeting}</span>{" "}
              {allDone
                ? "You solved every problem of the session. Nice work."
                : `${problems.length} problems for ${className}, picked from Codey's bank. Go in order or pick one: hints arrive if you get stuck.`}
            </p>
          </div>
          {!allDone && (
            <button
              type="button"
              onClick={() => onOpen(firstOpen)}
              className="hidden h-12 flex-none items-center gap-2 rounded-[14px] bg-ink px-6 text-[16px] font-medium text-white transition-[background-color,scale] duration-200 hover:bg-black active:scale-[0.98] md:flex"
            >
              {firstOpen === 0 ? "Start problem 1" : `Continue with problem ${firstOpen + 1}`}
              <ArrowDown className="size-[15px]" />
            </button>
          )}
        </div>

        <p className="mt-4 rounded-[16px] bg-surface-sunk px-4 py-3 text-[14px] leading-[1.5] text-ink-soft md:hidden">
          Open Codey on a laptop to solve these problems: join again with the same code and name.
        </p>

        <ol aria-label="Problems of the session" className="mt-6 flex min-h-0 flex-col gap-2 overflow-y-auto overscroll-contain p-[2px]">
          {problems.map((p, i) => {
            const solved = isSolved(p);
            const locked = isLocked(i);
            const hints = p.hints.length + p.classHints.length;
            return (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => onOpen(i)}
                  disabled={locked}
                  aria-label={locked ? `${p.title}: locked until you solve the problem before it` : undefined}
                  className={`group flex w-full items-center gap-4 rounded-[16px] border px-4 py-3 text-left transition-[border-color,box-shadow,opacity,background-color] duration-200 max-md:pointer-events-none ${
                    locked
                      ? "cursor-not-allowed border-dashed border-line bg-surface-sunk/60 text-ink-faint"
                      : "border-line bg-surface md:cursor-pointer md:hover:border-[#D9D2CD] md:hover:shadow-soft"
                  }`}
                >
                  <span
                    className={`flex size-10 flex-none items-center justify-center rounded-[12px] text-[17px] font-semibold tabular-nums ${
                      solved
                        ? "bg-heat-right text-white"
                        : locked
                          ? "bg-surface text-ink-faint"
                          : "bg-[var(--topic-soft)] text-[var(--topic-ink)]"
                    }`}
                  >
                    {solved ? <Check className="size-[18px]" /> : locked ? <LockIcon className="size-[16px]" /> : i + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[16px] font-semibold tracking-[-0.01em]">{p.title}</span>
                    <span className="mt-[2px] flex items-center gap-[6px] text-[13px] text-ink-soft">
                      {p.type === "blocks" ? <BlocksIcon className="size-[14px]" /> : <LinesIcon className="size-[14px]" />}
                      {p.type === "blocks" ? "Build it with blocks" : "Explain the code"}
                      {hints > 0 && !solved && (
                        <span className="flex items-center gap-1 text-ink-soft">
                          <span className="text-ink-faint">·</span>
                          <Bulb className="size-[13px]" />
                          {hints} {hints === 1 ? "hint" : "hints"}
                        </span>
                      )}
                      {solved && <span className="text-ink-faint">· Solved</span>}
                      {locked && <span className="text-ink-faint">· Solve the one before first</span>}
                    </span>
                  </span>
                  {!locked && (
                    <ArrowRight className="hidden size-4 text-ink-faint transition-[translate,color] duration-200 group-hover:translate-x-[2px] group-hover:text-ink md:block" />
                  )}
                </button>
              </li>
            );
          })}
        </ol>
        <p className="mt-4 hidden flex-none text-[13px] text-ink-faint md:block">
          Scroll, use the numbers on the left or press Page Down to move between problems.
        </p>
      </div>
    </SheetFrame>
  );
}

// -------------------------------------------------------------- locked problems

function LockIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <rect x="3" y="7" width="10" height="7" rx="2" />
      <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" />
    </svg>
  );
}

/**
 * A problem whose turn has not come is the same sheet as always (statement,
 * variables, workspace), so it can be read ahead, only greyed out and inert
 * (nothing can be clicked, typed or dragged), with a small pill pointing back
 * to the problem to solve first. Unlocking just lifts the grey.
 */
function LockedFrame({
  locked,
  unlockAt,
  onGo,
  children,
}: {
  locked: boolean;
  unlockAt: number;
  onGo: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <div
        inert={locked}
        aria-hidden={locked || undefined}
        className={`flex min-h-0 flex-1 flex-col transition-[opacity,filter] duration-500 ease-out ${
          locked ? "pointer-events-none opacity-55 grayscale select-none" : ""
        }`}
      >
        {children}
      </div>
      {locked && (
        <div className="pointer-events-none absolute inset-x-0 bottom-6 z-10 flex justify-center px-4">
          <p className="pointer-events-auto flex items-center gap-3 rounded-full border border-line bg-surface py-[6px] pr-[6px] pl-4 text-[14px] text-ink-soft shadow-[0_12px_32px_-12px_rgb(22_22_22/0.35)]">
            <LockIcon className="size-[15px] text-ink-faint" />
            <span>
              <span className="font-semibold text-ink">Locked</span> · solve problem {unlockAt} first
            </span>
            <button
              type="button"
              onClick={onGo}
              className="inline-flex h-8 items-center rounded-full bg-ink px-4 text-[13px] font-semibold text-white transition-[background-color,transform] duration-200 hover:bg-[#2a2a2a] active:scale-[0.98]"
            >
              Go to problem {unlockAt}
            </button>
          </p>
        </div>
      )}
    </div>
  );
}
