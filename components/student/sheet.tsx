import type { ReactNode } from "react";

import type { StudentProblem, TopicId } from "@/lib/contracts";

import { Check } from "./visuals";

/** One page of the worksheet: full height minus the top bar and the next sheet's peek. */
export function SheetFrame({
  index,
  ref,
  className = "",
  children,
}: {
  index: number;
  ref: (el: HTMLElement | null) => void;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      ref={ref}
      data-sheet={index}
      className={`student-sheet mb-[14px] flex-col overflow-hidden rounded-[24px] border border-line bg-surface shadow-soft md:snap-start ${className}`}
    >
      {children}
    </section>
  );
}

export type SheetProps<P extends StudentProblem> = {
  number: number;
  problem: P;
  topic: TopicId;
  studentId: string;
  preview: boolean;
  offline: boolean;
  solved: boolean;
  hasNext: boolean;
  onSolved: () => void;
  onNext: () => void;
  /** Live state of the sheet for the student's character (lifted to the worksheet). */
  onSignal: (problemId: string, signal: SheetSignal) => void;
};

/** What a sheet tells the worksheet about how the student is doing on it. */
export type SheetSignal = "calm" | "worried" | "stuck" | "solved";

/** Number, title, statement and the sheet's live status. */
export function SheetHeader({
  number,
  problem,
  solved,
  status,
  extra,
}: {
  number: number;
  problem: StudentProblem;
  solved: boolean;
  status: ReactNode;
  extra?: ReactNode;
}) {
  return (
    <div className="flex flex-none items-start gap-6">
      <div
        aria-hidden="true"
        className="w-[52px] flex-none text-[64px] leading-[0.9] font-semibold tracking-[-0.05em] text-[var(--topic)] tabular-nums"
      >
        {number}
      </div>
      <div className="min-w-0 flex-1">
        {/* Focus lands here when a button moves the student to this sheet. */}
        <h2
          tabIndex={-1}
          data-sheet-focus
          className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[28px] leading-[1.15] font-semibold tracking-[-0.025em] outline-none"
        >
          <span className="sr-only">Problem {number}: </span>
          {problem.title}
          {solved && (
            <span className="student-pop inline-flex h-7 items-center gap-[6px] rounded-full bg-[#E3F6EA] px-3 text-[13px] font-semibold tracking-normal text-[#0A6B36]">
              <Check className="size-[13px]" /> Solved
            </span>
          )}
        </h2>
        <p className="mt-[6px] max-w-[66ch] text-[17px] leading-[1.5] text-ink-soft">{problem.statement}</p>
        {extra}
      </div>
      {/* Fixed width: the status text changes every few seconds and must not reflow the statement. */}
      <div className="flex min-h-8 w-[340px] flex-none items-center justify-end gap-2 pt-1 text-right text-[14px] text-ink-soft" role="status" aria-live="polite">
        {status}
      </div>
    </div>
  );
}

export function SampleChip() {
  return (
    <span
      title="The route did not answer: development shows the sample fixture."
      className="inline-flex h-6 flex-none items-center rounded-full border border-dashed whitespace-nowrap border-ink-faint px-[10px] text-[12px] font-medium text-ink-soft"
    >
      Sample feedback
    </span>
  );
}
