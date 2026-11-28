/* Teacher view (owner: Alex). Spec: docs/PLAN.md (phases 3 and 4) and lib/contracts.ts. */

"use client";

import Link from "next/link";
import { useId, useState } from "react";

import { HINT_STREAK_THRESHOLD, type ClassHint, type ClassStudent, type HeatmapData } from "@/lib/contracts";
import { hintsFor, studentView, type StudentProblemView } from "@/lib/teacher/aggregate";

import { HeatLegend } from "../heatmap-lines";
import { HintComposer, HintHistory, useHintHash } from "../hint-composer";
import { Bulb, ChevronDown } from "../icons";
import { ProblemCard } from "../problem-card";
import { SessionGate } from "../session-gate";
import { STATE_HINT, STATE_LABEL, StatusCharacter } from "../status-character";
import { Collapse, Notice, PageHeader, SimulatedTag, TopicChip, buttonPrimary, buttonSecondary } from "../ui";

const firstName = (name: string) => name.split(" ")[0] ?? name;

/**
 * One student: the session problems they tried, each with their own heatmap
 * and a personal hint (AI draft from their lines, or the teacher's words).
 * "Send a hint" in the header opens it on the problem they need most.
 */
export function StudentScreen({ studentId }: { studentId: string }) {
  const [openFor, setOpenFor] = useState<string | null>(null);

  const openHint = (problemId: string) => {
    setOpenFor(problemId);
    // Once the card exists (the first snapshot may still be loading) and has
    // started to open, bring it into view.
    let tries = 0;
    const reveal = () => {
      const card = document.getElementById(`hint-${problemId}`);
      if (!card) {
        if (++tries < 30) window.setTimeout(reveal, 100);
        return;
      }
      card.scrollIntoView({
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
        block: "center",
      });
    };
    window.setTimeout(reveal, 80);
  };
  useHintHash(openHint);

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
        const focus = focusProblem(attempted);
        const stuckOn = attempted.find((v) => !v.progress.solved && v.progress.wrongStreak >= HINT_STREAK_THRESHOLD);
        const personal = hintsFor(heatmap.classHints, { studentId: student.id });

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
                <div className="flex items-end gap-6">
                  <p className="text-right text-[13px] text-ink-soft">
                    <span className="block text-[24px] font-semibold text-ink tabular-nums">
                      {solvedCount}
                      <span className="text-[15px] font-medium text-ink-faint"> / {total}</span>
                    </span>
                    problems solved
                  </p>
                  {focus && !stuckOn && (
                    <button type="button" onClick={() => openHint(focus.problem.id)} className={`${buttonSecondary} mb-[2px]`}>
                      <Bulb className="size-4" />
                      Send {firstName(student.name)} a hint
                    </button>
                  )}
                </div>
              }
            />

            {stuckOn && <StuckCallout student={student} view={stuckOn} onHint={() => openHint(stuckOn.problem.id)} />}

            {attempted.length === 0 ? (
              <Notice title={`${student.name} has not answered yet`}>
                Their problems appear here, line by line, as soon as they place their first block or explanation. You
                can send them a hint once they have tried a problem.
              </Notice>
            ) : (
              <div className="space-y-4">
                <HeatLegend mode="student" />
                {attempted.map(({ problem, progress }) => (
                  <ProblemCard
                    key={problem.id}
                    id={`hint-${problem.id}`}
                    mode="student"
                    problem={problem}
                    progress={progress}
                    footer={
                      <PersonalHint
                        student={student}
                        problemId={problem.id}
                        heatmap={heatmap}
                        hints={hintsFor(heatmap.classHints, { problemId: problem.id }).filter(
                          (h) => h.studentId === null || h.studentId === student.id,
                        )}
                        open={openFor === problem.id}
                        onToggle={() => setOpenFor((id) => (id === problem.id ? null : problem.id))}
                      />
                    }
                  />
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
                        className="flex items-center gap-2 rounded-full border border-line bg-surface py-[6px] pr-4 pl-[6px] text-[13px] font-medium text-ink transition-[border-color] duration-160 ease-calm hover:border-ink-faint"
                      >
                        <TopicChip topicId={problem.topicId} className="border-0 bg-surface-sunk" />
                        {problem.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {personal.length > 0 && (
              <section aria-labelledby="hints-to-student" className="mt-8">
                <h2 id="hints-to-student" className="mb-3 text-[15px] font-semibold text-ink">
                  Personal hints you sent to {firstName(student.name)}{" "}
                  <span className="font-medium text-ink-faint tabular-nums">{personal.length}</span>
                </h2>
                <HintHistory hints={personal} students={heatmap.students} problems={heatmap.problems} showProblem />
              </section>
            )}
          </>
        );
      }}
    </SessionGate>
  );
}

/** The problem a hint helps most: stuck first, then the latest unsolved one. */
function focusProblem(attempted: StudentProblemView[]): StudentProblemView | null {
  const unsolved = attempted.filter((v) => !v.progress.solved);
  if (unsolved.length === 0) return null;
  return [...unsolved].sort((a, b) => b.progress.wrongStreak - a.progress.wrongStreak)[0];
}

function StuckCallout({ student, view, onHint }: { student: ClassStudent; view: StudentProblemView; onHint: () => void }) {
  return (
    <div className="t-reveal mb-5 flex flex-wrap items-center gap-x-5 gap-y-3 rounded-card border border-line bg-surface px-5 py-4 shadow-soft">
      <StatusCharacter state="stuck" size={40} className="shrink-0" />
      <p className="min-w-0 flex-1 text-[14px] leading-[1.5] text-ink-soft">
        <span className="block text-[15px] font-semibold text-ink">
          {firstName(student.name)} is stuck on {view.problem.title}
        </span>
        {view.progress.wrongStreak} wrong in a row
        {view.progress.hintsShown > 0
          ? ` · Codey already showed ${view.progress.hintsShown} automatic ${view.progress.hintsShown === 1 ? "hint" : "hints"}.`
          : "."}{" "}
        A word from you can unblock them.
      </p>
      <button type="button" onClick={onHint} className={`${buttonPrimary} shrink-0`}>
        <Bulb className="size-4" />
        Send {firstName(student.name)} a hint
      </button>
    </div>
  );
}

function PersonalHint({
  student,
  problemId,
  heatmap,
  hints,
  open,
  onToggle,
}: {
  student: ClassStudent;
  problemId: string;
  heatmap: HeatmapData;
  hints: ClassHint[];
  open: boolean;
  onToggle: () => void;
}) {
  const panelId = useId();
  const mine = hints.filter((h) => h.studentId !== null).length;
  return (
    <div className="mt-4 border-t border-line pt-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[12.5px] text-ink-soft">
          {hints.length === 0
            ? "No hints from you on this problem yet."
            : `${mine} personal · ${hints.length - mine} to the whole class`}
        </p>
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          aria-controls={panelId}
          className={`inline-flex h-9 items-center gap-[6px] rounded-full border px-4 text-[13px] font-semibold transition-[background-color,border-color,color] duration-160 ease-calm ${
            open ? "border-ink bg-ink text-surface" : "border-line bg-surface text-ink hover:border-ink-faint"
          }`}
        >
          <Bulb className="size-[14px]" />
          Hint for {firstName(student.name)}
          <ChevronDown className={`size-[14px] transition-[rotate] duration-320 ease-calm ${open ? "rotate-180" : ""}`} />
        </button>
      </div>
      <Collapse open={open} id={panelId}>
        <div className="pt-4">
          <HintComposer problemId={problemId} student={student} />
          {hints.length > 0 && (
            <div className="mt-4">
              <p className="mb-2 text-[12.5px] font-semibold text-ink">What {firstName(student.name)} got on this problem</p>
              <HintHistory hints={hints} students={heatmap.students} />
            </div>
          )}
        </div>
      </Collapse>
    </div>
  );
}
