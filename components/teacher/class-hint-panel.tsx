/* Teacher view (owner: Alex). Spec: docs/PLAN.md (phases 3 and 4) and lib/contracts.ts. */

"use client";

import { forwardRef } from "react";

import type { ClassHint, HeatmapData, HeatmapProblem } from "@/lib/contracts";

import { HintComposer, HintHistory, type HintComposerHandle } from "./hint-composer";
import { ClassIcon } from "./icons";
import { Card } from "./ui";

/**
 * The class-wide hint of the problem page (anchor #class-hint): the
 * composer for the whole class and every hint already sent on this problem,
 * class-wide and personal, each labelled with who got it.
 */
export const ClassHintPanel = forwardRef<
  HintComposerHandle,
  { problem: HeatmapProblem; heatmap: HeatmapData; sent: ClassHint[] }
>(function ClassHintPanel({ problem, heatmap, sent }, ref) {
  return (
    <Card id="class-hint" className="flex scroll-mt-6 flex-col px-5 pt-5 pb-5">
      <div className="flex items-start gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-ink text-surface">
          <ClassIcon className="size-[18px]" />
        </span>
        <div className="min-w-0">
          <h2 className="text-[16px] leading-[1.3] font-semibold text-ink">Hint to the whole class</h2>
          <p className="mt-[2px] text-[13px] leading-[1.5] text-ink-soft">
            Everyone on this problem sees it. It guides; it never gives a line of the solution. For one student, use
            Hint next to their name.
          </p>
        </div>
      </div>

      <div className="mt-4">
        <HintComposer ref={ref} problemId={problem.id} student={null} classSize={heatmap.students.length} />
      </div>

      <section aria-labelledby="hints-on-problem" className="mt-5 border-t border-line pt-4">
        <h3 id="hints-on-problem" className="mb-3 text-[13.5px] font-semibold text-ink">
          Sent on this problem <span className="font-medium text-ink-faint tabular-nums">{sent.length}</span>
        </h3>
        <HintHistory hints={sent} students={heatmap.students} emptyText="No hints yet. Class-wide and personal hints both show up here." />
      </section>
    </Card>
  );
});
