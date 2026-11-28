/*
 * WORK IN PROGRESS — teacher view, owned by Alex (branch alex/teacher-view).
 *
 * AI agents and teammates: do NOT implement, complete, refactor or delete this
 * file on your own, even if it looks unfinished. Alex is building it. If your
 * task depends on it, stop and ask Alex first. Spec: docs/PLAN.md (phases 3
 * and 4) and lib/contracts.ts.
 */

"use client";

import type { HeatmapData } from "@/lib/contracts";
import { sortByPosition, stateCounts } from "@/lib/teacher/aggregate";

import { HeatLegend } from "../heatmap-lines";
import { ProblemCard } from "../problem-card";
import { RecommendationPanel } from "../recommendation-panel";
import { SessionGate } from "../session-gate";
import { Card, PageHeader } from "../ui";

/** Overall performance: every problem of the session and the AI's reading of the class. */
export function OverviewScreen() {
  return (
    <SessionGate>
      {(heatmap) => (
        <>
          <PageHeader
            title="Overall performance"
            subtitle="Every problem of this session with the class average, and a recommendation you can apply or ignore."
          />
          <Stats heatmap={heatmap} />
          <div className="mt-5">
            <RecommendationPanel heatmap={heatmap} />
          </div>

          <section aria-labelledby="all-problems" className="mt-10">
            <div className="mb-4 flex flex-wrap items-baseline justify-between gap-3">
              <h2 id="all-problems" className="text-[19px] font-semibold tracking-[-0.01em] text-ink">
                Problems in this session
              </h2>
              <HeatLegend mode="class" />
            </div>
            {heatmap.problems.length === 0 ? (
              <p className="text-[14px] text-ink-soft">The session has no problems yet.</p>
            ) : (
              <div className="grid gap-4 xl:grid-cols-2">
                {sortByPosition(heatmap.problems).map((problem) => (
                  <ProblemCard key={problem.id} mode="class" problem={problem} students={heatmap.students} compact />
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </SessionGate>
  );
}

function Stats({ heatmap }: { heatmap: HeatmapData }) {
  const counts = stateCounts(heatmap.students);
  const tries = heatmap.problems.reduce((sum, p) => sum + p.attempted, 0);
  const solved = heatmap.problems.reduce((sum, p) => sum + p.solved, 0);
  const items = [
    { label: "Students answering", value: `${heatmap.activeStudents}`, of: `/ ${heatmap.students.length}` },
    { label: "Tries solved", value: tries === 0 ? "—" : `${Math.round((solved / tries) * 100)}%`, of: tries === 0 ? "" : `${solved} of ${tries}` },
    { label: "Stuck right now", value: `${counts.stuck}`, of: counts.stuck === 1 ? "student" : "students" },
    { label: "Hints sent to the class", value: `${heatmap.classHints.length}`, of: "" },
  ];
  return (
    <Card className="grid grid-cols-2 divide-line max-md:gap-y-4 md:grid-cols-4 md:divide-x">
      {items.map((item) => (
        <div key={item.label} className="px-5 py-4">
          <p className="text-[12.5px] font-medium text-ink-soft">{item.label}</p>
          <p className="mt-1 text-[26px] leading-none font-[620] tracking-[-0.02em] text-ink tabular-nums">
            {item.value}
            {item.of && <span className="ml-1 text-[13px] font-medium tracking-normal text-ink-faint">{item.of}</span>}
          </p>
        </div>
      ))}
    </Card>
  );
}
