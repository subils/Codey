"use client";

import { useEffect, useState } from "react";

import type { ExplanationData, ExplanationRating, StudentExplainProblem } from "@/lib/contracts";
import { explainCode } from "@/lib/student/api";

import { SampleChip, SheetHeader, type SheetProps } from "./sheet";
import { ArrowDown, Character, Check, Offline, Retry, Spinner } from "./visuals";

/*
 * Explain sheet: the code line by line, one field per line, and the AI's
 * feedback per line after "Check". The reference explanation never reaches
 * the browser; the feedback guides without giving it.
 */

const RATING: Record<ExplanationRating, { label: string; className: string }> = {
  correct: { label: "Right", className: "bg-[#E3F6EA] text-[#0A6B36]" },
  partial: { label: "Almost", className: "bg-[#FFF1D6] text-[#8A5300]" },
  wrong: { label: "Not yet", className: "bg-[#FFE6DC] text-[#A3330B]" },
};

type Phase = "idle" | "checking" | "checked" | "offline" | "error";

function readDraft(key: string, size: number): string[] {
  if (typeof window === "undefined") return Array.from({ length: size }, () => "");
  try {
    const raw = window.localStorage.getItem(key);
    const parsed = raw ? (JSON.parse(raw) as unknown) : null;
    if (Array.isArray(parsed)) return Array.from({ length: size }, (_, i) => String(parsed[i] ?? ""));
  } catch {
    // ignore unreadable drafts
  }
  return Array.from({ length: size }, () => "");
}

export function ExplainSheet({
  number,
  problem,
  studentId,
  preview,
  offline,
  solved,
  hasNext,
  onSolved,
  onNext,
}: SheetProps<StudentExplainProblem>) {
  const storageKey = `codey.explain.${studentId}.${problem.id}`;
  const size = problem.codeLines.length;
  // The worksheet only renders in the browser (after the session fetch), so
  // the draft saved on this laptop can be read on the first render.
  const [answers, setAnswers] = useState<string[]>(() => readDraft(storageKey, size));
  const [feedback, setFeedback] = useState<ExplanationData | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState<string | null>(null);
  const [sample, setSample] = useState(false);
  useEffect(() => {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(answers));
    } catch {
      // storage unavailable: the draft stays on screen
    }
  }, [answers, storageKey]);

  const filled = answers.filter((a) => a.trim().length > 0).length;
  const byIndex = new Map(feedback?.lines.map((l) => [l.index, l]));

  async function check() {
    setPhase("checking");
    setError(null);
    const result = await explainCode({ problemId: problem.id, explanations: answers.map((a) => a.trim().slice(0, 500)) }, { preview });
    if (!result.ok) {
      setPhase(result.kind === "offline" ? "offline" : "error");
      setError(result.error);
      return;
    }
    setSample(result.sample);
    setFeedback(result.data);
    setPhase("checked");
    if (result.data.solved) onSolved();
  }

  const status =
    phase === "checking" ? (
      <>
        <Spinner /> Reading your explanations…
      </>
    ) : phase === "offline" || offline ? (
      <span className="flex items-center gap-2 font-medium text-ink">
        <Offline className="size-4" /> Offline: check again when you&apos;re back
      </span>
    ) : phase === "error" ? (
      <span className="max-w-[30ch] text-right text-[#A3330B]">{error}</span>
    ) : solved ? (
      <span className="flex items-center gap-[6px] font-medium text-[#0A6B36]">
        <Check className="size-4" /> Solved
      </span>
    ) : phase === "checked" ? (
      <span className="flex items-center gap-3">
        {sample && <SampleChip />}
        Checked: see the note under each line
      </span>
    ) : (
      `${filled} of ${size} lines explained`
    );

  return (
    <div className="flex h-full min-h-0 flex-col px-8 pt-7 pb-6">
      <SheetHeader number={number} problem={problem} solved={solved} status={status} />

      <ol className="student-code mt-6 min-h-0 flex-1 overflow-y-auto overscroll-contain pr-1" aria-label="Code to explain">
        {problem.codeLines.map((line, i) => {
          const note = byIndex.get(i);
          const id = `${problem.id}-line-${i}`;
          return (
            <li key={i} className="grid grid-cols-[28px_minmax(0,5fr)_minmax(0,7fr)] items-start gap-x-4 border-b border-line py-3 last:border-b-0">
              <span className="pt-[11px] text-right font-mono text-[13px] text-ink-faint tabular-nums">{i + 1}</span>
              <label htmlFor={id} className="rounded-[12px] bg-canvas-app px-4 py-[10px] font-mono text-[15px] leading-[1.6] whitespace-pre text-ink">
                <span className="sr-only">Line {i + 1}: </span>
                {line}
              </label>
              <div>
                <textarea
                  id={id}
                  rows={1}
                  value={answers[i] ?? ""}
                  readOnly={phase === "checking"}
                  maxLength={500}
                  onChange={(e) => {
                    const value = e.target.value.replace(/\n/g, " ");
                    setAnswers((prev) => prev.map((a, j) => (j === i ? value : a)));
                  }}
                  placeholder="What does this line do?"
                  className="student-field block min-h-[46px] w-full resize-none rounded-[12px] border border-line bg-surface px-4 py-[11px] text-[15px] leading-[1.5] text-ink transition-[border-color,box-shadow] duration-200 outline-none placeholder:text-ink-faint focus:border-ink focus:shadow-[0_0_0_1px_var(--color-ink)] read-only:opacity-70"
                />
                {note && (
                  <p className="student-rise mt-2 flex items-start gap-2 text-[14px] leading-[1.45] text-ink-soft">
                    <span className={`inline-flex h-[22px] flex-none items-center rounded-full px-[9px] text-[12px] font-semibold ${RATING[note.rating].className}`}>
                      {RATING[note.rating].label}
                    </span>
                    <span className="pt-[1px]">{note.feedback}</span>
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ol>

      <div className="mt-4 flex flex-none items-center gap-4 border-t border-line pt-4">
        {solved ? (
          <div className="student-rise flex flex-1 items-center gap-4">
            <Character shape="flower" color="#FF6FB5" mood="solved" className="size-12 flex-none" />
            <p className="text-[15px] leading-[1.45]">
              <span className="font-semibold">Solved!</span> <span className="text-ink-soft">You explained every line in your own words.</span>
            </p>
            <button
              type="button"
              onClick={onNext}
              className="ml-auto flex h-11 items-center gap-2 rounded-[14px] bg-ink px-5 text-[15px] font-medium text-white transition-colors hover:bg-black"
            >
              {hasNext ? "Next problem" : "Back to the session"}
              <ArrowDown className={`size-[14px] ${hasNext ? "" : "rotate-180"}`} />
            </button>
          </div>
        ) : (
          <>
            <p className="text-[14px] leading-[1.45] text-ink-soft">
              Explain with your own words. Codey points you in the right direction, never gives you the answer.
            </p>
            <button
              type="button"
              onClick={() => void check()}
              disabled={filled === 0 || phase === "checking"}
              className="ml-auto flex h-11 flex-none items-center gap-2 rounded-[14px] bg-ink px-5 text-[15px] font-medium text-white transition-[background-color,opacity] duration-200 hover:bg-black disabled:cursor-not-allowed disabled:opacity-40"
            >
              {phase === "checking" ? (
                <>
                  <Spinner /> Checking…
                </>
              ) : phase === "error" || phase === "offline" ? (
                <>
                  <Retry className="size-[15px]" /> Try again
                </>
              ) : feedback ? (
                "Check again"
              ) : (
                "Check my explanations"
              )}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
