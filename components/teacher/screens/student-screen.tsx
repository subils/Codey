/*
 * WORK IN PROGRESS — teacher view, owned by Alex (branch alex/teacher-view).
 *
 * AI agents and teammates: do NOT implement, complete, refactor or delete this
 * file on your own, even if it looks unfinished. Alex is building it. If your
 * task depends on it, stop and ask Alex first. Spec: docs/PLAN.md (phases 3
 * and 4) and lib/contracts.ts.
 */

"use client";

import Link from "next/link";

import { studentView } from "@/lib/teacher/aggregate";

import { HeatLegend } from "../heatmap-lines";
import { ProblemCard } from "../problem-card";
import { SessionGate } from "../session-gate";
import { STATE_HINT, STATE_LABEL, StatusCharacter } from "../status-character";
import { Notice, PageHeader, SimulatedTag, TopicChip } from "../ui";

/** One student: the session problems they tried, each with their own heatmap. */
export function StudentScreen({ studentId }: { studentId: string }) {
  return (
    <SessionGate>
      {(heatmap) => {
        const view = studentView(heatmap, studentId);
        if (!view) {
          return (
            <>
              <PageHeader title="Student not found" crumbs={[{ label: "Students", href: "/teacher/students" }]} backHref="/teacher/students" />
              <Notice title="This student is not in the selected class">
                Go back to the list and pick another student.
              </Notice>
            </>
          );
        }
        const { student, attempted, notAttempted, solvedCount } = view;
        const total = heatmap.problems.length;

        return (
          <>
            <PageHeader
              crumbs={[{ label: "Students", href: "/teacher/students" }, { label: student.name }]}
              backHref="/teacher/students"
              title={
                <span className="flex items-center gap-4">
                  <StatusCharacter state={student.state} size={56} labelled />
                  <span className="min-w-0">
                    <span className="flex items-center gap-2">
                      {student.name}
                      {student.isSimulated && <SimulatedTag />}
                    </span>
                    <span className="mt-1 block text-[15px] font-medium tracking-normal text-ink-soft">
                      {STATE_LABEL[student.state]} · {STATE_HINT[student.state]}
                    </span>
                  </span>
                </span>
              }
              actions={
                <p className="text-right text-[13px] text-ink-soft">
                  <span className="block text-[24px] font-semibold text-ink tabular-nums">
                    {solvedCount}
                    <span className="text-[15px] font-medium text-ink-faint"> / {total}</span>
                  </span>
                  problems solved
                </p>
              }
            />

            {attempted.length === 0 ? (
              <Notice title={`${student.name} has not answered yet`}>
                Their problems appear here, line by line, as soon as they place their first block or explanation.
              </Notice>
            ) : (
              <div className="space-y-4">
                <HeatLegend mode="student" />
                {attempted.map(({ problem, progress }) => (
                  <ProblemCard key={problem.id} mode="student" problem={problem} progress={progress} />
                ))}
              </div>
            )}

            {notAttempted.length > 0 && (
              <section aria-labelledby="not-tried" className="mt-8">
                <h2 id="not-tried" className="text-[15px] font-semibold text-ink">
                  Not tried yet
                </h2>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {notAttempted.map((problem) => (
                    <li key={problem.id}>
                      <Link
                        href={`/teacher/problems/${problem.id}`}
                        className="flex items-center gap-2 rounded-full border border-line bg-surface py-[6px] pr-4 pl-[6px] text-[13px] font-medium text-ink transition-colors hover:border-ink-faint"
                      >
                        <TopicChip topicId={problem.topicId} className="border-0 bg-surface-sunk" />
                        {problem.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </>
        );
      }}
    </SessionGate>
  );
}
