/* Teacher view (owner: Alex). Spec: docs/PLAN.md (phases 3 and 4) and lib/contracts.ts. */

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { STUDENT_STATES } from "@/lib/contracts";
import { previousTopic, stateCounts } from "@/lib/teacher/aggregate";
import { useTeacherData } from "@/lib/teacher/teacher-data-provider";
import { useAction } from "@/lib/teacher/use-action";

import { ArrowRight, PanelIcon, Power } from "./icons";
import { STATE_HINT, STATE_LABEL, StatusCharacter } from "./status-character";
import { Collapse, InlineError, Skeleton, TopicChip, buttonQuiet, buttonSecondary } from "./ui";

const timeFormat = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" });

/**
 * Right info panel of the reference dashboard (08), 300px: the class code to
 * project, active students, the class by state, the topic now and before,
 * and "Close session". Collapses on medium screens (`onCollapse`).
 */
export function SessionPanel({ onCollapse }: { onCollapse?: () => void }) {
  const { selectedClass, sessionId, heatmap, actions } = useTeacherData();
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [close, closing] = useAction(actions.closeSession);

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-[68px] shrink-0 items-center justify-between border-b border-line px-5">
        <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-ink">Session</h2>
        {onCollapse && (
          <button
            type="button"
            onClick={onCollapse}
            aria-label="Hide session panel"
            className="grid size-8 place-items-center rounded-full text-ink-soft transition-[background-color,border-color,color] duration-160 ease-calm hover:bg-surface-sunk hover:text-ink"
          >
            <PanelIcon className="size-4" />
          </button>
        )}
      </div>

      <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
        {!selectedClass ? (
          <Skeleton className="h-[120px]" />
        ) : (
          <>
            {/* The code students type: big enough to read from the back row. */}
            <section className="rounded-[18px] border border-line bg-surface px-4 py-4 shadow-soft">
              <p className="text-[12.5px] font-medium text-ink-soft">Class code</p>
              <p className="mt-1 font-mono text-[34px] leading-none font-semibold tracking-[0.12em] text-ink uppercase">
                {selectedClass.joinCode}
              </p>
              <p className="mt-2 text-[12.5px] leading-[1.45] text-ink-soft">
                Students open Codey and type this code with their name.
              </p>
              <TeacherKey value={selectedClass.teacherKey} />
            </section>

            {!sessionId ? (
              <section className="rounded-[18px] border border-dashed border-line px-4 py-4">
                <p className="text-[14px] font-semibold text-ink">No active session</p>
                <p className="mt-1 text-[13px] leading-[1.5] text-ink-soft">
                  Pick a topic to start one. Students who join will see its problems.
                </p>
                <Link href="/teacher/topics" className={`${buttonSecondary} mt-3`}>
                  Choose a topic <ArrowRight className="size-4" />
                </Link>
                {selectedClass.lastWrapped && (
                  <Link
                    href={`/teacher/wrapped/${selectedClass.lastWrapped.sessionId}`}
                    className="mt-3 flex text-[13px] font-semibold text-ink-soft underline decoration-line underline-offset-4 transition-colors hover:text-ink"
                  >
                    Open the last class Wrapped
                  </Link>
                )}
              </section>
            ) : !heatmap ? (
              <Skeleton className="h-[220px]" />
            ) : (
              <SessionFacts />
            )}
          </>
        )}
      </div>

      {sessionId && (
        <div className="shrink-0 border-t border-line px-5 py-4">
          {/* The question and the button trade places in height, without a jump. */}
          <Collapse open={confirming}>
            <div className="space-y-3 pb-1">
              <p className="text-[13px] leading-[1.5] text-ink">
                Close the session for everyone? Students stop seeing its problems and the class Wrapped opens.
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={closing.pending}
                  onClick={async () => {
                    const closedId = sessionId;
                    const done = await close();
                    if (done === null) return;
                    setConfirming(false);
                    // The class Wrapped opens right away (students wait until it starts).
                    if (closedId) router.push(`/teacher/wrapped/${closedId}`);
                  }}
                  className="inline-flex h-10 flex-1 items-center justify-center rounded-button bg-ink px-4 text-[13.5px] font-semibold text-surface transition-[background-color] duration-160 ease-calm hover:bg-[#2a2a2a] disabled:bg-ink-faint"
                >
                  {closing.pending ? "Closing…" : "Yes, close it"}
                </button>
                <button type="button" onClick={() => setConfirming(false)} className={buttonSecondary}>
                  Cancel
                </button>
              </div>
              {closing.error && <InlineError>{closing.error}</InlineError>}
            </div>
          </Collapse>
          <Collapse open={!confirming}>
            <button type="button" onClick={() => setConfirming(true)} className={`${buttonSecondary} w-full`}>
              <Power className="size-4" /> Close session
            </button>
          </Collapse>
        </div>
      )}
    </div>
  );
}

function SessionFacts() {
  const { heatmap, selectedClass } = useTeacherData();
  if (!heatmap || !selectedClass) return null;

  const total = heatmap.students.length || selectedClass.studentCount;
  const counts = stateCounts(heatmap.students);
  const share = total === 0 ? 0 : heatmap.activeStudents / total;
  const before = previousTopic(heatmap.session.problems, heatmap.session.topic.id);

  return (
    <>
      <section className="rounded-[18px] border border-line bg-surface px-4 py-4 shadow-soft">
        <p className="text-[12.5px] font-medium text-ink-soft">Active students</p>
        <p className="mt-1 text-[28px] leading-none font-[620] tracking-[-0.02em] text-ink tabular-nums">
          {heatmap.activeStudents}
          <span className="text-[16px] font-medium text-ink-faint"> / {total}</span>
        </p>
        <div
          role="meter"
          aria-label="Students who have answered"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={heatmap.activeStudents}
          className="mt-3 h-[6px] overflow-hidden rounded-full bg-surface-sunk"
        >
          <div className="h-full rounded-full bg-ink transition-[width] duration-700 ease-calm" style={{ width: `${share * 100}%` }} />
        </div>
      </section>

      <section aria-labelledby="by-state">
        <h3 id="by-state" className="text-[14px] font-semibold text-ink">
          The class right now
        </h3>
        <ul className="mt-3 space-y-[6px]">
          {STUDENT_STATES.map((state) => (
            <li key={state} title={STATE_HINT[state]} className="flex items-center gap-3 text-[13.5px]">
              <StatusCharacter state={state} size={22} />
              <span className="flex-1 text-ink-soft">{STATE_LABEL[state]}</span>
              <span className="font-semibold text-ink tabular-nums">{counts[state]}</span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="properties">
        <h3 id="properties" className="text-[14px] font-semibold text-ink">
          Properties
        </h3>
        <dl className="mt-3 space-y-[10px] text-[13px]">
          <div className="flex items-center justify-between gap-3">
            <dt className="text-ink-soft">Topic now</dt>
            <dd>
              <TopicChip topicId={heatmap.session.topic.id} />
            </dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-ink-soft">Topic before</dt>
            <dd>{before ? <TopicChip topicId={before} /> : <span className="font-semibold text-ink">—</span>}</dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-ink-soft">Problems</dt>
            <dd className="font-semibold text-ink tabular-nums">{heatmap.problems.length}</dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-ink-soft">Started</dt>
            <dd className="font-semibold text-ink tabular-nums">
              {timeFormat.format(new Date(heatmap.session.createdAt))}
            </dd>
          </div>
        </dl>
      </section>
    </>
  );
}

/**
 * The class's teacher key, hidden until asked for (the class code above is
 * projected; the key is not). With the code, it opens the class anywhere.
 */
function TeacherKey({ value }: { value: string }) {
  const [shown, setShown] = useState(false);
  return (
    <div className="mt-3 border-t border-line pt-3">
      <p className="text-[12.5px] font-medium text-ink-soft">Teacher key · only for you</p>
      <div className="mt-1 flex items-center gap-2">
        <p className="font-mono text-[15px] font-semibold tracking-[0.12em] text-ink">{shown ? value : "••••-••••"}</p>
        <button type="button" onClick={() => setShown((v) => !v)} className={`${buttonQuiet} h-7 px-2 text-[12px]`}>
          {shown ? "Hide" : "Show"}
        </button>
      </div>
      <p className="mt-1 text-[12px] leading-[1.45] text-ink-faint">With the class code, it opens this class from any device.</p>
    </div>
  );
}
