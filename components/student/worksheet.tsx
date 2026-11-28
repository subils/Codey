"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { CodeyBadge } from "@/components/brand/codey-mark";
import type { StudentProblem, StudentSessionData } from "@/lib/contracts";

import { BlocksSheet } from "./blocks-sheet";
import { ExplainSheet } from "./explain-sheet";
import { SheetFrame } from "./sheet";
import { ArrowDown, ArrowRight, BlocksIcon, Character, Check, LinesIcon, Offline, SessionIcon, TOPIC_META, TopicGlyph, avatarFor, topicStyle } from "./visuals";

/*
 * The worksheet (direction contract in .impeccable/surfaces/app-student.md):
 * the session cover and every problem are full-height sheets in one
 * scroll-snapping column; the next sheet's header peeks at the bottom. The
 * index rail on the left tracks the sheet in view and jumps between sheets.
 * Phones only get the cover: problems are solved on a laptop.
 */

type Session = NonNullable<StudentSessionData["session"]>;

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
  const solvedCount = problems.filter(isSolved).length;

  const scroller = useRef<HTMLDivElement>(null);
  const sheets = useRef<(HTMLElement | null)[]>([]);
  const [active, setActive] = useState(0);
  const [visited, setVisited] = useState<Set<number>>(() => new Set([0]));

  useEffect(() => {
    const root = scroller.current;
    if (!root) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const index = Number((entry.target as HTMLElement).dataset.sheet);
          setActive(index);
          setVisited((prev) => (prev.has(index) ? prev : new Set(prev).add(index)));
        }
      },
      { root, threshold: 0.55 },
    );
    sheets.current.forEach((el) => el && observer.observe(el));
    return () => observer.disconnect();
  }, [problems.length]);

  // Scroll only the worksheet column (scrollIntoView would also move the page).
  const goTo = useCallback((index: number, smooth = true) => {
    const root = scroller.current;
    const sheet = sheets.current[index];
    if (!root || !sheet) return;
    root.scrollTo({ top: sheet.offsetTop, behavior: smooth ? "smooth" : "instant" });
  }, []);

  // A student who already started lands on the first problem left to do.
  useEffect(() => {
    const started = problems.some((p) => p.progress.solved || p.progress.wrongStreak > 0 || p.progress.hintsShown > 0);
    if (!started) return;
    const next = problems.findIndex((p) => !p.progress.solved);
    if (next >= 0) goTo(next + 1, false);
    // Only on mount: later navigation belongs to the student.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Warm the Blockly chunk while the student reads the cover.
  useEffect(() => {
    const id = window.setTimeout(() => void import("./blocks-workbench"), 600);
    return () => window.clearTimeout(id);
  }, []);

  const avatar = avatarFor(student.name);
  const markSolved = useCallback((id: string) => setSolvedHere((prev) => (prev.has(id) ? prev : new Set(prev).add(id))), []);

  return (
    <div className="student-worksheet flex h-dvh bg-canvas-app" style={topicStyle(session.topic.id)}>
      {/* Index rail */}
      <nav aria-label="Problems" className="hidden w-[96px] flex-none flex-col items-center border-r border-line bg-surface py-5 md:flex">
        <Link href="/" aria-label="Codey home" className="mb-6 rounded-full">
          <CodeyBadge className="size-11" />
        </Link>
        <ol className="flex flex-col items-center gap-[10px]">
          <li>
            <RailTab active={active === 0} onClick={() => goTo(0)} label={`Today's session: ${topic.label}`}>
              <SessionIcon className="size-[20px]" />
              <small>session</small>
            </RailTab>
          </li>
          {problems.map((p, i) => (
            <li key={p.id}>
              <RailTab
                active={active === i + 1}
                solved={isSolved(p)}
                onClick={() => goTo(i + 1)}
                label={`Problem ${i + 1}: ${p.title}${isSolved(p) ? ", solved" : ""}`}
              >
                <span className="text-[20px] leading-none font-semibold tabular-nums">{i + 1}</span>
                <small>{p.type === "blocks" ? "blocks" : "explain"}</small>
              </RailTab>
            </li>
          ))}
        </ol>
        <div className="mt-auto" title={student.name}>
          <Character shape={avatar.shape} color={avatar.color} mood="calm" className="size-11" label={`You: ${student.name}`} />
        </div>
      </nav>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-[72px] flex-none items-center gap-3 px-4 sm:px-8">
          <Link href="/" aria-label="Codey home" className="rounded-full md:hidden">
            <CodeyBadge className="size-10" />
          </Link>
          <span className="flex h-[30px] items-center gap-2 rounded-[10px] border border-line bg-surface px-3 text-[14px] font-medium text-ink-soft">
            <span className="size-2 rounded-full bg-[var(--topic)]" aria-hidden="true" />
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
            returning={returning}
            onOpen={(i) => goTo(i + 1)}
          />
          {problems.map((p, i) => {
            const next = i + 1 < problems.length ? () => goTo(i + 2) : () => goTo(0);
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
                {p.type === "blocks" ? (
                  <BlocksSheet {...common} problem={p} mounted={visited.has(i + 1)} />
                ) : (
                  <ExplainSheet {...common} problem={p} />
                )}
              </SheetFrame>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function RailTab({
  children,
  active,
  solved,
  onClick,
  label,
}: {
  children: React.ReactNode;
  active: boolean;
  solved?: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-current={active ? "step" : undefined}
      className={`relative flex h-16 w-14 flex-col items-center justify-center gap-[5px] rounded-[16px] border text-ink-soft transition-[background-color,border-color,color,box-shadow] duration-300 ease-out [&_small]:text-[11px] [&_small]:leading-none [&_small]:font-medium ${
        active
          ? "border-[var(--topic)] bg-[var(--topic)] text-[var(--topic-on)] shadow-[0_12px_24px_-12px_rgb(22_22_22/0.35)] [&_small]:text-[var(--topic-on)]"
          : "border-line bg-surface hover:border-[#D9D2CD] hover:text-ink [&_small]:text-ink-faint"
      }`}
    >
      {children}
      {solved && (
        <span className="absolute -top-[6px] -right-[6px] flex size-5 items-center justify-center rounded-full bg-heat-right text-white ring-2 ring-surface">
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
  returning: boolean;
  onOpen: (index: number) => void;
};

function CoverSheet({ ref, student, className, session, problems, isSolved, returning, onOpen }: CoverProps) {
  const topic = TOPIC_META[session.topic.id];
  const firstOpen = problems.findIndex((p) => !isSolved(p));
  const allDone = firstOpen === -1;

  return (
    <SheetFrame index={0} ref={ref} className="flex">
      <div className="grid h-full min-h-0 gap-6 p-5 sm:p-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-10">
        {/* Topic field */}
        <div className="student-topic-field relative flex min-h-[220px] flex-col justify-end overflow-hidden rounded-[20px] p-7 text-[var(--topic-on)]">
          <div
            className="absolute top-[42%] left-1/2 hidden -translate-x-1/2 -translate-y-1/2 lg:block"
            aria-hidden="true"
          >
            <TopicGlyph topic={session.topic.id} className="size-[clamp(120px,13vw,184px)]" />
          </div>
          <div className="absolute top-6 right-6 lg:hidden" aria-hidden="true">
            <TopicGlyph topic={session.topic.id} className="size-16" />
          </div>
          <h1 className="text-[clamp(2.6rem,5vw,4.25rem)] leading-[0.95] font-semibold tracking-[-0.04em]">{topic.label}</h1>
          <p className="mt-4 max-w-[34ch] text-[16px] leading-[1.5]">
            Your teacher started this session for {className}. The problems were picked from Codey&apos;s bank.
          </p>
        </div>

        {/* Problems */}
        <div className="flex min-h-0 flex-col">
          <h2 className="text-[clamp(1.6rem,2.4vw,2rem)] leading-[1.1] font-semibold tracking-[-0.03em]">
            {returning ? "Welcome back" : "Hi"}, {student}
          </h2>
          <p className="mt-2 text-[16px] leading-[1.5] text-ink-soft">
            {allDone
              ? "You solved every problem of the session. Nice work."
              : `${problems.length} problems today. Go in order or pick one: hints arrive if you get stuck.`}
          </p>
          <p className="mt-4 rounded-[16px] bg-surface-sunk px-4 py-3 text-[14px] leading-[1.5] text-ink-soft md:hidden">
            Open Codey on a laptop to solve these problems: join again with the same code and name.
          </p>
          <ol className="mt-6 flex min-h-0 flex-col gap-2 overflow-y-auto overscroll-contain lg:flex-none">
            {problems.map((p, i) => {
              const solved = isSolved(p);
              return (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => onOpen(i)}
                    className="group flex w-full items-center gap-4 rounded-[16px] border border-line bg-surface px-4 py-3 text-left transition-[border-color,box-shadow] duration-200 max-md:pointer-events-none md:cursor-pointer md:hover:border-[#D9D2CD] md:hover:shadow-soft"
                  >
                    <span
                      className={`flex size-10 flex-none items-center justify-center rounded-[12px] text-[17px] font-semibold tabular-nums ${
                        solved ? "bg-heat-right text-white" : "bg-[var(--topic-soft)] text-[var(--topic-ink)]"
                      }`}
                    >
                      {solved ? <Check className="size-[18px]" /> : i + 1}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[16px] font-semibold tracking-[-0.01em]">{p.title}</span>
                      <span className="mt-[2px] flex items-center gap-[6px] text-[13px] text-ink-soft">
                        {p.type === "blocks" ? <BlocksIcon className="size-[14px]" /> : <LinesIcon className="size-[14px]" />}
                        {p.type === "blocks" ? "Build it with blocks" : "Explain the code"}
                        {solved && <span className="text-ink-faint">· Solved</span>}
                      </span>
                    </span>
                    <ArrowRight className="hidden size-4 text-ink-faint transition-transform duration-200 group-hover:translate-x-[2px] group-hover:text-ink md:block" />
                  </button>
                </li>
              );
            })}
          </ol>
          <div className="hidden items-center gap-4 pt-6 md:flex">
            {!allDone && (
              <button
                type="button"
                onClick={() => onOpen(firstOpen)}
                className="flex h-12 items-center gap-2 rounded-[14px] bg-ink px-6 text-[16px] font-medium text-white transition-colors hover:bg-black"
              >
                {firstOpen === 0 ? "Start problem 1" : `Continue with problem ${firstOpen + 1}`}
                <ArrowDown className="size-[15px]" />
              </button>
            )}
            <span className="text-[14px] text-ink-soft">Scroll or use the numbers on the left to move between problems.</span>
          </div>
        </div>
      </div>
    </SheetFrame>
  );
}
