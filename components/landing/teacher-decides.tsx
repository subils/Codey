"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";

import { CodeyMark } from "@/components/brand/codey-mark";

import { CHARACTER_COLORS, Character, SHAPES, type Mood } from "./class-characters";
import { ArrowRight, Check, ChevronDown, Spark, Undo, Users } from "./icons";
import "./landing-sections.css";
import { SAMPLE_CLASS_SIZE, SUM_TO_N, WRONG_STUDENTS, heatFill, percent } from "./sample-class";

/**
 * "The teacher decides": the product's core truth, played out on a dark
 * stage. On the left, the SAMPLE class as a seating plan of 25 Codey
 * characters; on the right, the live class window with the line-by-line
 * heatmap, the AI's recommendation and two choices.
 *
 * - Pick a line in the heatmap: the students who got it wrong look confused
 *   (spiral eye) and step forward; the rest stay calm.
 * - Pick what comes next: the class reacts and the window shows the decision.
 *   The AI recommends, the teacher decides.
 *
 * Runtime cost is kept low on purpose: static CSS backgrounds (gradients, a
 * dot grid and a 128px pre-rendered grain tile), transitions only on
 * transform/opacity, a cursor spotlight moved with transform (compositor
 * only, fine pointers only), and the "Live" pulse paused off-screen.
 */

type Decision = null | "loops" | "conditionals";

const RECOMMENDED_LINE = 2; // for i in range(1, n + 1):
const LOOPS = "#FF7A00"; // topic-loops
const CONDITIONALS = "#9A62C8"; // topic-conditionals

/** Seat → character, deterministic: shapes and colours never line up in a pattern. */
const SEATS = Array.from({ length: SAMPLE_CLASS_SIZE }, (_, i) => ({
  shape: SHAPES[(i * 3 + Math.floor(i / 5)) % SHAPES.length]!,
  color: CHARACTER_COLORS[(i * 4 + Math.floor(i / 5) * 2) % CHARACTER_COLORS.length]!,
}));

export function TeacherDecides() {
  const [selected, setSelected] = useState(RECOMMENDED_LINE);
  const [decision, setDecision] = useState<Decision>(null);
  // The seating plan follows the last thing touched: a line, or the decision.
  const [classView, setClassView] = useState<"line" | "decision">("line");
  const [inView, setInView] = useState(false);
  const [onScreen, setOnScreen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const spotRef = useRef<HTMLDivElement>(null);
  const heatRef = useRef<HTMLDivElement>(null);
  const changeRef = useRef<HTMLButtonElement>(null);
  const choiceRef = useRef<HTMLButtonElement>(null);
  const firstRender = useRef(true);

  // Heat bars grow once when the heatmap scrolls into view.
  useEffect(() => {
    const node = heatRef.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setInView(true);
          io.disconnect();
        }
      },
      { threshold: 0.35 },
    );
    io.observe(node);
    return () => io.disconnect();
  }, []);

  // Infinite motion (the "Live" pulse) only runs while the panel is on screen.
  useEffect(() => {
    const node = panelRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([entry]) => setOnScreen(!!entry?.isIntersecting));
    io.observe(node);
    return () => io.disconnect();
  }, []);

  // Cursor spotlight: transform only, one write per frame, fine pointers only.
  useEffect(() => {
    const panel = panelRef.current;
    const spot = spotRef.current;
    if (!panel || !spot) return;
    const ok = window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    if (!ok.matches) return;
    let frame = 0;
    let x = 0;
    let y = 0;
    const paint = () => {
      frame = 0;
      spot.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    };
    const move = (e: PointerEvent) => {
      const r = panel.getBoundingClientRect();
      x = e.clientX - r.left;
      y = e.clientY - r.top;
      if (!frame) frame = requestAnimationFrame(paint);
    };
    const enter = () => (spot.dataset.on = "true");
    const leave = () => (spot.dataset.on = "false");
    panel.addEventListener("pointermove", move, { passive: true });
    panel.addEventListener("pointerenter", enter);
    panel.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(frame);
      panel.removeEventListener("pointermove", move);
      panel.removeEventListener("pointerenter", enter);
      panel.removeEventListener("pointerleave", leave);
    };
  }, []);

  // Keep keyboard focus on the control that replaced the one just pressed.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    (decision ? changeRef : choiceRef).current?.focus({ preventScroll: true });
  }, [decision]);

  const decide = (d: Decision) => {
    setDecision(d);
    setClassView(d ? "decision" : "line");
  };
  const pickLine = (i: number) => {
    setSelected(i);
    setClassView("line");
  };

  const line = SUM_TO_N[selected]!;
  const rec = SUM_TO_N[RECOMMENDED_LINE]!;
  const showDecision = classView === "decision" && decision !== null;
  const stuck = new Set(WRONG_STUDENTS[selected]);
  const needed = new Set(WRONG_STUDENTS[RECOMMENDED_LINE]);

  return (
    <section id="for-teachers" aria-labelledby="decides-title" className="px-3">
      <div
        ref={panelRef}
        data-onscreen={onScreen}
        className="ls-decides relative isolate overflow-hidden rounded-[1.5rem] px-5 pt-[72px] pb-[80px] sm:px-8 lg:rounded-[2rem] lg:pt-[112px] lg:pb-[120px]"
      >
        <div aria-hidden="true" className="ls-decides-dots" />
        <div ref={spotRef} aria-hidden="true" data-on="false" className="ls-decides-spot" />

        <div className="relative mx-auto max-w-[1136px]">
          <header className="grid gap-x-[48px] gap-y-[18px] md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] md:items-start">
            <h2
              id="decides-title"
              className="text-[clamp(2.25rem,4.2vw,3.5rem)] leading-[1.04] font-[560] tracking-[-0.04em] text-balance text-white"
            >
              The AI recommends.
              <br /> You decide.
            </h2>
            <p className="max-w-[31rem] text-[clamp(16px,1.25vw,18px)] leading-[1.55] tracking-[-0.01em] text-white/[0.64] text-pretty md:justify-self-end md:pt-[0.2em]">
              Codey scores every answer line by line and suggests what to reinforce, with its reason. It never picks
              for you: the next class is your call.
            </p>
          </header>

          <div className="mt-[48px] grid gap-[20px] lg:mt-[64px] lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-[24px]">
            {/* ---------------- The class: seating plan ---------------- */}
            <div className="flex flex-col rounded-[24px] border border-white/[0.09] bg-white/[0.035] p-[16px] sm:p-[24px]">
              <div className="flex items-center justify-between gap-[12px]">
                <span className="flex items-center gap-[7px] text-[13px] font-medium whitespace-nowrap text-white/[0.78]">
                  <Users className="size-[14px]" />
                  <span>
                    Sample class<span className="hidden sm:inline"> · {SAMPLE_CLASS_SIZE} students</span>
                  </span>
                </span>
                <span className="flex items-center gap-[10px] text-[12px] whitespace-nowrap text-white/50">
                  <span className="flex items-center gap-[5px]">
                    <Character shape="circle" color="#B48ADB" mood="stuck" className="size-[16px]" />
                    Stuck
                  </span>
                  <span className="flex items-center gap-[5px]">
                    <Character shape="circle" color="#B48ADB" mood="calm" ghost className="size-[16px]" />
                    Got it
                  </span>
                </span>
              </div>

              <div className="mt-[18px] grid h-[26px] place-items-center rounded-full border border-white/[0.08] bg-white/[0.04] text-[11.5px] font-medium text-white/40">
                Board
              </div>

              <div
                key={showDecision ? decision : "line"}
                role="img"
                aria-label={
                  showDecision
                    ? `Seating plan of the sample class: everyone ready for ${decision === "loops" ? "Loops" : "Conditionals"}.`
                    : `Seating plan of the sample class: ${line.wrong} of ${SAMPLE_CLASS_SIZE} students got line ${selected + 1} wrong.`
                }
                className="mx-auto mt-[18px] grid w-full max-w-[380px] flex-1 grid-cols-5 content-center gap-x-[6px] gap-y-[10px] sm:gap-x-[10px] sm:gap-y-[14px] lg:max-w-none"
              >
                {SEATS.map((seat, i) => {
                  let mood: Mood = "calm";
                  let state: "up" | "down" | "even" = "even";
                  let ring: string | null = null;
                  if (showDecision) {
                    if (decision === "loops") {
                      mood = needed.has(i) ? "focused" : "calm";
                      ring = needed.has(i) ? LOOPS : null;
                    } else {
                      mood = "happy";
                    }
                  } else if (stuck.has(i)) {
                    mood = "stuck";
                    state = "up";
                  } else {
                    state = "down";
                  }
                  return (
                    <div
                      key={i}
                      data-state={state}
                      data-hop={showDecision}
                      className="ls-seat relative mx-auto aspect-square w-full max-w-[60px]"
                      style={{ "--i": i } as CSSProperties}
                    >
                      <span aria-hidden="true" className="ls-seat-shadow" />
                      <span
                        aria-hidden="true"
                        className="ls-seat-ring"
                        style={{ borderColor: ring ?? "transparent", opacity: ring ? 1 : 0 }}
                      />
                      <Character
                        shape={seat.shape}
                        color={seat.color}
                        mood={mood}
                        ghost={state === "down"}
                        className="ls-seat-char relative size-full"
                      />
                    </div>
                  );
                })}
              </div>

              <div aria-live="polite" className="mt-[20px] flex min-h-[52px] items-end gap-[12px] border-t border-white/[0.08] pt-[16px]">
                {showDecision ? (
                  <p className="ls-rise text-[14px] leading-[1.45] text-white/60">
                    <span className="block text-[12.5px] font-medium text-white/45">Next class</span>
                    <span className="text-[18px] font-semibold tracking-[-0.02em] text-white">
                      {decision === "loops" ? "Loops, with range end values" : "Conditionals"}
                    </span>
                  </p>
                ) : (
                  <>
                    <span className="text-[40px] leading-[0.9] font-semibold tracking-[-0.04em] text-white tabular-nums">
                      {line.wrong}
                    </span>
                    <span className="pb-[2px] text-[14px] leading-[1.35] text-white/60">
                      of {SAMPLE_CLASS_SIZE} students got
                      <br /> line {selected + 1} wrong
                    </span>
                    <span className="ml-auto hidden items-center gap-[6px] pb-[3px] text-[12.5px] text-white/40 lg:flex">
                      Pick a line
                      <ArrowRight className="size-[13px]" />
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* ---------------- Product window ---------------- */}
            <div className="ls-window w-full min-w-0 rounded-[24px] bg-white">
              {/* window bar */}
              <div className="flex flex-wrap items-center gap-x-[12px] gap-y-[8px] border-b border-black/[0.06] px-[18px] py-[14px] sm:px-[22px]">
                <CodeyMark className="h-[18px] w-auto text-ink" />
                <span className="flex items-center gap-[6px] text-[13.5px] text-ink-soft">
                  Live class
                  <ChevronDown className="size-[12px] -rotate-90 text-ink-faint" />
                  <span className="font-semibold text-ink">Sum from 1 to n</span>
                </span>
                <span className="ml-auto flex items-center gap-[8px]">
                  <span className="hidden items-center gap-[6px] text-[12.5px] font-medium text-ink-soft sm:flex">
                    <span className="relative grid size-[8px] place-items-center">
                      <span className="ls-pulse absolute inset-0 rounded-full bg-ink" />
                      <span className="relative size-[8px] rounded-full bg-ink" />
                    </span>
                    Live
                  </span>
                  <span className="flex items-center gap-[5px] rounded-[8px] border border-black/[0.07] bg-[#FAFAF9] px-[8px] py-[4px] text-[12px] font-medium text-ink-soft">
                    <Users className="size-[13px]" />
                    Sample class
                  </span>
                </span>
              </div>

              <div className="px-[14px] pt-[18px] pb-[16px] sm:px-[22px] sm:pt-[20px] sm:pb-[22px]">
                {/* heatmap */}
                <div className="flex items-center justify-between gap-[12px] px-[4px]">
                  <h3 className="text-[14px] font-semibold tracking-[-0.01em] text-ink">Heatmap by line</h3>
                  <span className="flex items-center gap-[8px] text-[11.5px] font-medium text-ink-faint">
                    Wrong
                    <span aria-hidden="true" className="ls-heat-scale h-[6px] w-[56px] rounded-full" />
                    Right
                  </span>
                </div>

                <div ref={heatRef} className="mt-[12px] space-y-[6px]">
                  {SUM_TO_N.map((l, i) => {
                    const heat = heatFill(l.wrong);
                    const isSel = i === selected;
                    return (
                      <button
                        key={l.code}
                        type="button"
                        aria-pressed={isSel}
                        aria-label={`Line ${i + 1}: ${l.code.trim()}, ${percent(l.wrong)}% of students wrong`}
                        onClick={() => pickLine(i)}
                        className={`grid w-full grid-cols-[18px_minmax(0,1fr)_auto] items-center gap-[8px] rounded-[12px] p-[4px] pr-[10px] text-left transition-[box-shadow,background-color] duration-200 sm:grid-cols-[22px_minmax(0,1fr)_112px] sm:gap-[10px] sm:pr-[12px] ${
                          isSel
                            ? "bg-white shadow-[0_0_0_1.5px_#161616,0_10px_24px_-12px_rgb(22_22_22/0.3)]"
                            : "hover:bg-black/[0.03]"
                        }`}
                      >
                        <span className="text-center text-[12px] text-ink-faint tabular-nums">{i + 1}</span>
                        <span
                          className="flex h-[36px] min-w-0 items-center overflow-hidden rounded-[8px] px-[9px] sm:px-[12px]"
                          style={{ background: heat.background }}
                        >
                          <code className="truncate font-mono text-[11.5px] whitespace-pre text-ink sm:text-[13.5px]">
                            {l.code}
                          </code>
                        </span>
                        <span className="flex items-center gap-[10px]">
                          <span className="w-[34px] text-right text-[13px] font-semibold text-ink tabular-nums">
                            {percent(l.wrong)}%
                          </span>
                          <span className="hidden h-[6px] flex-1 overflow-hidden rounded-full bg-black/[0.06] sm:block">
                            <span
                              className="block h-full origin-left rounded-full transition-transform duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
                              style={{
                                width: `${Math.max(4, percent(l.wrong))}%`,
                                background: heat.solid,
                                transform: inView ? "scaleX(1)" : "scaleX(0)",
                                transitionDelay: inView ? `${120 + i * 70}ms` : "0ms",
                              }}
                            />
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>

                <p aria-live="polite" className="mt-[12px] min-h-[42px] px-[4px] text-[13.5px] leading-[1.5] text-ink-soft">
                  <span className="font-semibold text-ink">
                    Line {selected + 1} · {line.wrong} of {SAMPLE_CLASS_SIZE} wrong.
                  </span>{" "}
                  {line.note}
                </p>

                {/* recommendation / decision */}
                <div className="ls-ai-card mt-[14px] rounded-[18px] p-[18px] sm:p-[20px]">
                  {decision === null ? (
                    <div key="rec" className="ls-rise">
                      <div className="flex items-center gap-[8px]">
                        <span className="grid size-[24px] place-items-center rounded-[8px] bg-ink text-white">
                          <Spark className="size-[13px]" />
                        </span>
                        <span className="text-[13px] font-semibold text-ink">AI recommendation</span>
                        <span className="ml-auto text-[12px] text-ink-faint">You decide</span>
                      </div>
                      <p className="mt-[12px] text-[clamp(17px,1.5vw,19px)] leading-[1.3] font-semibold tracking-[-0.02em] text-ink text-balance">
                        Reinforce <code className="font-mono text-[0.92em] font-medium">range</code> end values —{" "}
                        {rec.wrong} of {SAMPLE_CLASS_SIZE} students
                      </p>
                      <p className="mt-[6px] text-[14px] leading-[1.5] text-ink-soft">
                        <code className="font-mono text-[0.95em]">range(1, n)</code> stops before n, and almost half
                        the class expects it to include n.
                      </p>
                      <div className="mt-[18px] flex flex-wrap items-center gap-[10px]">
                        <button
                          ref={choiceRef}
                          type="button"
                          onClick={() => decide("loops")}
                          className="flex h-[44px] items-center gap-[8px] rounded-[14px] bg-ink px-[18px] text-[14.5px] font-medium text-white shadow-[0_8px_18px_-10px_rgb(22_22_22/0.6)] transition-transform duration-200 hover:-translate-y-px active:translate-y-0"
                        >
                          Reinforce Loops
                        </button>
                        <button
                          type="button"
                          onClick={() => decide("conditionals")}
                          className="flex h-[44px] items-center gap-[8px] rounded-full border border-black/[0.1] bg-white px-[18px] text-[14.5px] font-medium text-ink transition-[transform,border-color] duration-200 hover:-translate-y-px hover:border-black/20 active:translate-y-0"
                        >
                          Move on to Conditionals
                          <ArrowRight className="size-[14px]" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div key={decision} className="ls-rise">
                      <div className="flex items-start gap-[12px]">
                        <span
                          className="grid size-[32px] shrink-0 place-items-center rounded-full text-white"
                          style={{ background: decision === "loops" ? LOOPS : CONDITIONALS }}
                        >
                          <Check className="size-[16px]" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-[13px] font-semibold text-ink-soft">You decided the next class</p>
                          <p className="mt-[4px] text-[clamp(17px,1.5vw,19px)] leading-[1.3] font-semibold tracking-[-0.02em] text-ink">
                            {decision === "loops" ? (
                              <>
                                Loops, with <code className="font-mono text-[0.92em] font-medium">range</code> end
                                values
                              </>
                            ) : (
                              "Conditionals"
                            )}
                          </p>
                          <p className="mt-[6px] text-[14px] leading-[1.5] text-ink-soft">
                            {decision === "loops"
                              ? "Codey will pick Loops problems from the bank that practise where range stops."
                              : "Codey will pick problems from the Conditionals bank. The heatmap stays here."}
                          </p>
                        </div>
                      </div>
                      <button
                        ref={changeRef}
                        type="button"
                        onClick={() => decide(null)}
                        className="mt-[16px] ml-[44px] flex items-center gap-[6px] rounded-[8px] text-[13.5px] font-medium text-ink underline-offset-4 hover:underline"
                      >
                        <Undo className="size-[14px]" />
                        Change decision
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
