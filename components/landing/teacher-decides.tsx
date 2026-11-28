"use client";

import { useEffect, useRef, useState } from "react";

import { CodeyMark } from "@/components/brand/codey-mark";

import { ArrowRight, Check, ChevronDown, Spark, Undo, Users } from "./icons";
import "./landing-sections.css";
import { SAMPLE_CLASS_SIZE, SUM_TO_N, heatFill, percent } from "./sample-class";

/**
 * "The teacher decides": the product's core truth as an interactive panel.
 * A live heatmap of a SAMPLE class (synthetic data, labelled), the AI's
 * recommendation with its reason, and two choices. Picking one shows the
 * decided state: the AI recommends, the teacher decides the next topic.
 */

type Decision = null | "loops" | "conditionals";

const RECOMMENDED_LINE = 2; // for i in range(1, n + 1):

export function TeacherDecides() {
  const [selected, setSelected] = useState(RECOMMENDED_LINE);
  const [decision, setDecision] = useState<Decision>(null);
  const [inView, setInView] = useState(false);
  const heatRef = useRef<HTMLDivElement>(null);
  const changeRef = useRef<HTMLButtonElement>(null);
  const choiceRef = useRef<HTMLButtonElement>(null);
  const firstRender = useRef(true);

  // Heat bars grow when the heatmap scrolls into view.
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

  // Keep keyboard focus on the control that replaced the one just pressed.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    (decision ? changeRef : choiceRef).current?.focus({ preventScroll: true });
  }, [decision]);

  const line = SUM_TO_N[selected]!;
  const rec = SUM_TO_N[RECOMMENDED_LINE]!;

  return (
    <section aria-labelledby="decides-title" className="px-3">
      <div className="relative isolate overflow-hidden rounded-[1.5rem] bg-[#ECE7FB] px-5 py-[64px] sm:px-8 lg:rounded-[2rem] lg:px-[72px] lg:py-[96px]">
        {/* soft light from the top-left corner */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-[30%] -left-[10%] -z-10 h-[90%] w-[70%] rounded-full bg-white/60 blur-[90px]"
        />

        <div className="mx-auto grid max-w-[1200px] items-center gap-[48px] xl:grid-cols-[minmax(0,6fr)_minmax(0,7fr)] xl:gap-[64px]">
          {/* Copy */}
          <div className="max-w-[32rem]">
            <h2
              id="decides-title"
              className="text-[clamp(2.25rem,4.2vw,3.5rem)] leading-[1.04] font-[560] tracking-[-0.04em] text-ink"
            >
              The AI recommends.
              <br /> You decide.
            </h2>
            <p className="mt-[22px] text-[clamp(16px,1.25vw,18px)] leading-[1.55] tracking-[-0.01em] text-ink-soft text-pretty">
              Codey scores every answer line by line and suggests what to reinforce, with its reason. It never picks
              for you: the next class is your call.
            </p>

            <div className="mt-[36px] max-w-[22rem]">
              <div
                aria-hidden="true"
                className="h-[10px] rounded-full"
                style={{
                  background:
                    "linear-gradient(90deg, color-mix(in oklab, #FF5A1E 70%, white), color-mix(in oklab, #FF5A1E 10%, white) 46%, color-mix(in oklab, #12A957 10%, white) 54%, color-mix(in oklab, #12A957 70%, white))",
                }}
              />
              <div className="mt-[10px] flex justify-between text-[13px] font-semibold text-ink">
                <span>Wrong</span>
                <span>Right</span>
              </div>
              <p className="mt-[4px] text-[13px] leading-[1.5] text-ink-soft">
                Each line of the solution takes a colour. The stronger it is, the more students it reflects.
              </p>
            </div>
          </div>

          {/* Product window */}
          <div className="w-full max-w-[720px] min-w-0 rounded-[24px] border border-black/[0.06] bg-white shadow-[0_2px_4px_rgb(40_30_80/0.04),0_32px_64px_-24px_rgb(60_40_120/0.28)]">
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
                  Sample class · {SAMPLE_CLASS_SIZE} students
                </span>
              </span>
            </div>

            <div className="px-[18px] pt-[18px] pb-[18px] sm:px-[22px] sm:pt-[20px] sm:pb-[22px]">
              {/* heatmap */}
              <div className="flex items-baseline justify-between">
                <h3 className="text-[14px] font-semibold tracking-[-0.01em] text-ink">Heatmap by line</h3>
                <span className="text-[12px] text-ink-faint">% of students wrong</span>
              </div>

              <div ref={heatRef} data-inview={inView} className="mt-[12px] space-y-[6px]">
                {SUM_TO_N.map((l, i) => {
                  const heat = heatFill(l.wrong);
                  const isSel = i === selected;
                  return (
                    <button
                      key={l.code}
                      type="button"
                      aria-pressed={isSel}
                      onClick={() => setSelected(i)}
                      className={`group grid w-full grid-cols-[22px_minmax(0,1fr)_auto] items-center gap-[10px] rounded-[12px] p-[4px] pr-[12px] text-left transition-[box-shadow,background-color] duration-200 sm:grid-cols-[22px_minmax(0,1fr)_112px] ${
                        isSel
                          ? "bg-white shadow-[0_0_0_1.5px_#161616,0_10px_24px_-12px_rgb(22_22_22/0.3)]"
                          : "hover:bg-black/[0.025]"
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
                  Line {selected + 1} · {line.wrong} of {SAMPLE_CLASS_SIZE} students wrong.
                </span>{" "}
                {line.note}
              </p>

              {/* recommendation / decision */}
              <div className="mt-[16px] rounded-[18px] border border-black/[0.06] bg-[#FAFAF9] p-[18px] sm:p-[20px]">
                {decision === null ? (
                  <div key="rec" className="ls-rise">
                    <div className="flex items-center gap-[8px]">
                      <span className="grid size-[24px] place-items-center rounded-[8px] bg-ink text-white">
                        <Spark className="size-[13px]" />
                      </span>
                      <span className="text-[13px] font-semibold text-ink">AI recommendation</span>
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
                        onClick={() => setDecision("loops")}
                        className="flex h-[44px] items-center gap-[8px] rounded-[14px] bg-ink px-[18px] text-[14.5px] font-medium text-white shadow-[0_8px_18px_-10px_rgb(22_22_22/0.6)] transition-transform duration-200 hover:-translate-y-px active:translate-y-0"
                      >
                        Reinforce Loops
                      </button>
                      <button
                        type="button"
                        onClick={() => setDecision("conditionals")}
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
                        style={{ background: decision === "loops" ? "#FF7A00" : "#9A62C8" }}
                      >
                        <Check className="size-[16px]" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[13px] font-semibold text-ink-soft">You decided the next class</p>
                        <p className="mt-[4px] text-[clamp(17px,1.5vw,19px)] leading-[1.3] font-semibold tracking-[-0.02em] text-ink">
                          {decision === "loops" ? (
                            <>
                              Loops, with <code className="font-mono text-[0.92em] font-medium">range</code> end values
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
                      onClick={() => setDecision(null)}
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
    </section>
  );
}
