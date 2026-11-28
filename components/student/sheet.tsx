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
};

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
        <h2 className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[28px] leading-[1.15] font-semibold tracking-[-0.025em]">
          <span className="sr-only">Problem {number}: </span>
          {problem.title}
          {solved && (
            <span className="inline-flex h-7 items-center gap-[6px] rounded-full bg-[#E3F6EA] px-3 text-[13px] font-semibold tracking-normal text-[#0A6B36]">
              <Check className="size-[13px]" /> Solved
            </span>
          )}
        </h2>
        <p className="mt-[6px] max-w-[66ch] text-[17px] leading-[1.5] text-ink-soft">{problem.statement}</p>
        <TeacherNote hints={problem.classHints} />
        {extra}
      </div>
      <div className="flex min-h-8 flex-none items-center gap-2 pt-1 text-[14px] text-ink-soft" role="status" aria-live="polite">
        {status}
      </div>
    </div>
  );
}

/**
 * The latest hint the teacher sent to the whole class on this problem
 * (POST /api/sessions/[id]/class-hints). It arrives with the session refresh.
 */
function TeacherNote({ hints }: { hints: StudentProblem["classHints"] }) {
  const latest = hints.at(-1);
  if (!latest) return null;
  return (
    <aside
      aria-label="Hint from your teacher"
      className="mt-3 max-w-[66ch] rounded-[14px] border border-pastel-lavender bg-pastel-lavender/35 px-4 py-3"
    >
      <p className="text-[12.5px] font-semibold tracking-[0.02em] text-ink-soft uppercase">
        From your teacher{hints.length > 1 ? ` · ${hints.length} hints` : ""}
      </p>
      <p className="mt-1 text-[16px] leading-[1.5] text-ink">{latest.text}</p>
    </aside>
  );
}

export function SampleChip() {
  return (
    <span
      title="The route did not answer: development shows the sample fixture."
      className="inline-flex h-6 items-center rounded-full border border-dashed border-ink-faint px-[10px] text-[12px] font-medium text-ink-soft"
    >
      Sample feedback
    </span>
  );
}
