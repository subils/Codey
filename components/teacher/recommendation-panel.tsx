/* Teacher view (owner: Alex). Spec: docs/PLAN.md (phases 3 and 4) and lib/contracts.ts. */

"use client";

import Link from "next/link";
import { useState, type CSSProperties } from "react";

import type { HeatmapData, Recommendation, StudentState, TopicId } from "@/lib/contracts";
import {
  humanizeCode,
  looksLikeExplain,
  problemTitleFor,
  readableText,
  topicVerdict,
  type Verdict,
} from "@/lib/teacher/aggregate";
import { useTeacherData } from "@/lib/teacher/teacher-data-provider";
import { TOPIC_LOOK, isTopicId } from "@/lib/teacher/topics";
import { useAction } from "@/lib/teacher/use-action";

import { ArrowRight, Blocks, Check, Explain, Redo, Spark } from "./icons";
import { StatusCharacter } from "./status-character";
import { Card, InlineError, Notice, TopicTile, buttonPrimary, buttonQuiet, buttonSecondary } from "./ui";

const VERDICT_TEXT: Record<Verdict, (topic: string) => string> = {
  stay: (topic) => `Stay on ${topic}`,
  advance: (topic) => `Advance to ${topic}`,
  review: (topic) => `Review ${topic}`,
};

const timeFormat = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" });
const MAX_FACES = 5;

/** Stagger index for the reveal (globals.css .t-reveal / .t-grow). */
const at = (i: number) => ({ "--i": i }) as CSSProperties;

/**
 * The AI's reading of the class (POST /api/sessions/[id]/recommendations),
 * laid out to be scanned in seconds: one headline, where students slip
 * (with counts drawn as bars), the exercises it suggests (by title), and the
 * next step it proposes, kept apart from the teacher's decision ("You
 * decide"). It proposes; the teacher applies an option or ignores it.
 */
export function RecommendationPanel({ heatmap }: { heatmap: HeatmapData }) {
  const { recommendation, actions } = useTeacherData();
  const [ask, asking] = useAction(actions.requestRecommendation);
  const rereading = asking.pending && recommendation !== null;

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4 sm:px-6">
        <div className="flex items-center gap-[10px]">
          <span className="grid size-8 place-items-center rounded-full bg-ink text-surface">
            <Spark className={`size-4 ${asking.pending ? "t-breathe" : ""}`} />
          </span>
          <div>
            <h2 className="text-[16px] leading-tight font-semibold text-ink">AI recommendation</h2>
            <p className="text-[12.5px] text-ink-soft" aria-live="polite">
              {asking.pending
                ? "Reading the class…"
                : recommendation
                  ? `Read at ${timeFormat.format(new Date(recommendation.createdAt))} · it proposes, you decide`
                  : "It proposes, you decide"}
            </p>
          </div>
        </div>
        {recommendation && (
          <button type="button" onClick={() => ask()} disabled={asking.pending} className={`${buttonQuiet} min-w-[118px]`}>
            <Redo className="size-[14px]" />
            {asking.pending ? "Reading…" : "Read again"}
          </button>
        )}
      </div>

      <div className="px-5 py-5 sm:px-6 sm:py-6">
        {asking.notAvailable ? (
          <Notice title="Recommendation not available yet">
            The recommendation needs its API route, which is not ready. The heatmap below is live.
          </Notice>
        ) : recommendation ? (
          <div
            aria-busy={rereading || undefined}
            className={`transition-[opacity,filter] duration-320 ease-calm ${rereading ? "pointer-events-none opacity-45 saturate-50" : ""}`}
          >
            <RecommendationBody
              key={recommendation.id + recommendation.createdAt}
              recommendation={recommendation}
              heatmap={heatmap}
            />
          </div>
        ) : asking.pending ? (
          <ReadingSkeleton />
        ) : (
          <div className="t-fade flex flex-wrap items-center gap-x-8 gap-y-4">
            <p className="max-w-[56ch] flex-1 text-[14.5px] leading-[1.55] text-ink-soft">
              The AI reads the heatmap and what each student keeps getting wrong, then tells you where the class
              slips and whether to stay on this topic, move on or review one. Nothing changes until you choose.
            </p>
            <button type="button" onClick={() => ask()} className={`${buttonPrimary} min-w-[176px]`}>
              <Spark className="size-4" />
              Read my class
            </button>
          </div>
        )}
        {asking.error && !asking.notAvailable && (
          <div className="mt-4">
            <InlineError>{asking.error}</InlineError>
          </div>
        )}
      </div>
    </Card>
  );
}

/** Placeholder with the shape of the reading, so nothing jumps when it arrives. */
function ReadingSkeleton() {
  return (
    <div aria-busy="true" aria-label="Reading the class" className="t-fade grid gap-8 lg:grid-cols-12">
      <div className="space-y-6 lg:col-span-7">
        <div className="space-y-[10px]">
          <span className="t-shimmer block h-5 w-[92%] rounded-full" />
          <span className="t-shimmer block h-5 w-[64%] rounded-full" />
        </div>
        <div className="space-y-5">
          {[0.8, 0.45].map((w) => (
            <div key={w} className="space-y-[8px]">
              <span className="t-shimmer block h-4 w-[30%] rounded-full" />
              <span className="t-shimmer block h-[10px] rounded-full" style={{ width: `${w * 100}%` }} />
              <span className="t-shimmer block h-3 w-[70%] rounded-full" />
            </div>
          ))}
        </div>
        <span className="t-shimmer block h-[64px] rounded-[16px]" />
      </div>
      <span className="t-shimmer block min-h-[260px] rounded-[20px] lg:col-span-5" />
    </div>
  );
}

function RecommendationBody({ recommendation, heatmap }: { recommendation: Recommendation; heatmap: HeatmapData }) {
  const { topics, actions } = useTeacherData();
  const [apply, applying] = useAction(actions.applyRecommendation);
  const [ignored, setIgnored] = useState(false);
  const { payload } = recommendation;
  const current = heatmap.session.topic.id;
  const total = heatmap.students.length;
  const stateById = new Map(heatmap.students.map((s) => [s.id, s.state]));
  const misconceptionByCode = new Map(heatmap.misconceptions.map((m) => [m.code, m]));

  // Every code and id the AI may write is shown as words.
  const codes = new Map<string, string>();
  for (const m of heatmap.misconceptions) codes.set(m.code, m.concept.replace(/_/g, " "));
  for (const r of payload.reinforce) if (!codes.has(r.misconceptionCode)) codes.set(r.misconceptionCode, humanizeCode(r.misconceptionCode).toLowerCase());
  const read = (text: string) => readableText(text, { codes, problems: heatmap.problems });

  const [main, ...alternatives] = payload.nextTopics;
  const verdictOf = (topicId: TopicId) => topicVerdict(current, topicId, topics);
  const titleOf = (topicId: TopicId) => {
    const verdict = verdictOf(topicId);
    return verdict ? VERDICT_TEXT[verdict](TOPIC_LOOK[topicId].label) : TOPIC_LOOK[topicId].label;
  };
  const chosen = recommendation.chosenTopicId;
  const decided = Boolean(chosen) || ignored;
  const weakMax = Math.max(1, ...payload.reinforce.map((r) => r.studentCount));
  let i = 0;

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <div className="min-w-0 space-y-7 lg:col-span-7">
        {/* The reading, in one or two sentences. */}
        <p
          className="t-reveal max-w-[52ch] text-[19px] leading-[1.42] font-[560] tracking-[-0.015em] text-balance text-ink"
          style={at(i++)}
        >
          {read(payload.summary)}
        </p>

        {payload.reinforce.length > 0 && (
          <section aria-labelledby="slip">
            <h3 id="slip" className="t-reveal text-[13.5px] font-semibold text-ink" style={at(i++)}>
              Where they slip
            </h3>
            <ul className="mt-3 space-y-4">
              {payload.reinforce.map((item) => {
                const m = misconceptionByCode.get(item.misconceptionCode);
                // Two misconceptions can share a concept ("range"): then name the misconception itself.
                const conceptTaken = payload.reinforce.some(
                  (other) =>
                    other.misconceptionCode !== item.misconceptionCode &&
                    m?.concept !== undefined &&
                    misconceptionByCode.get(other.misconceptionCode)?.concept === m.concept,
                );
                const label = humanizeCode(conceptTaken ? item.misconceptionCode : m?.concept ?? item.misconceptionCode);
                const detail = m?.description ?? read(item.why);
                const share = total > 0 ? item.studentCount / total : 0;
                const faces = m?.students ?? [];
                const n = i++;
                return (
                  <li key={item.misconceptionCode} className="t-reveal" style={at(n)}>
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="text-[14.5px] font-semibold text-ink">{label}</span>
                      <span className="shrink-0 text-[13px] text-ink-soft tabular-nums">
                        <span className="text-[15px] font-semibold text-ink">{item.studentCount}</span> of {total}
                      </span>
                    </div>
                    <div className="mt-[7px] flex items-center gap-3">
                      <div
                        role="meter"
                        aria-label={`${label}: students`}
                        aria-valuemin={0}
                        aria-valuemax={total}
                        aria-valuenow={item.studentCount}
                        className="h-[10px] flex-1 overflow-hidden rounded-full bg-surface-sunk"
                      >
                        <div
                          className="t-grow h-full rounded-full bg-heat-wrong"
                          style={{ ...at(n), width: `${Math.max(4, (total > 0 ? share : item.studentCount / weakMax) * 100)}%` }}
                        />
                      </div>
                      {faces.length > 0 && (
                        <span className="flex shrink-0 -space-x-[7px]" title={faces.map((f) => f.name).join(", ")}>
                          {faces.slice(0, MAX_FACES).map((f) => (
                            <span key={f.id} className="rounded-full bg-surface p-[1.5px]">
                              <StatusCharacter state={(stateById.get(f.id) ?? "working") as StudentState} size={18} />
                            </span>
                          ))}
                          {faces.length > MAX_FACES && (
                            <span className="grid h-[21px] min-w-[21px] place-items-center rounded-full bg-surface-sunk px-1 text-[10.5px] font-semibold text-ink-soft">
                              +{faces.length - MAX_FACES}
                            </span>
                          )}
                        </span>
                      )}
                    </div>
                    <p className="mt-[6px] line-clamp-2 max-w-[60ch] text-[13px] leading-[1.5] text-ink-soft">{detail}</p>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {payload.exercises.length > 0 && (
          <section aria-labelledby="exercises">
            <h3 id="exercises" className="t-reveal text-[13.5px] font-semibold text-ink" style={at(i++)}>
              Exercises it suggests
            </h3>
            <ul className="mt-3 grid gap-2">
              {payload.exercises.map((exercise) => {
                const inSession = heatmap.problems.find((p) => p.id === exercise.problemId);
                const info = recommendation.exerciseInfo?.[exercise.problemId];
                const explain = info ? info.type === "explain" : inSession ? inSession.type === "explain" : looksLikeExplain(exercise.problemId);
                const prefix = exercise.problemId.split("-")[0];
                const topicId = info?.topicId ?? inSession?.topicId ?? (isTopicId(prefix) ? prefix : null);
                const TypeIcon = explain ? Explain : Blocks;
                const content = (
                  <>
                    <span className="grid size-9 shrink-0 place-items-center rounded-[11px] bg-surface-sunk text-ink">
                      <TypeIcon className="size-[17px]" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-x-2 gap-y-[2px]">
                        <span className="text-[14px] font-semibold text-ink">
                          {info?.title ?? problemTitleFor(exercise.problemId, heatmap.problems)}
                        </span>
                        <span className="text-[12px] text-ink-soft">
                          {explain ? "Explain the code" : "Build with blocks"}
                          {topicId ? ` · ${TOPIC_LOOK[topicId].label}` : ""}
                          {inSession ? "" : " · from the bank"}
                        </span>
                      </span>
                      <span className="mt-[2px] line-clamp-2 block text-[13px] leading-[1.5] text-ink-soft">
                        {read(exercise.why)}
                      </span>
                    </span>
                  </>
                );
                return (
                  <li key={exercise.problemId} className="t-reveal" style={at(i++)}>
                    {inSession ? (
                      <Link
                        href={`/teacher/problems/${inSession.id}`}
                        className="group flex items-start gap-3 rounded-[16px] border border-line bg-surface px-3 py-3 transition-[border-color,box-shadow] duration-160 ease-calm hover:border-ink-faint hover:shadow-soft"
                      >
                        {content}
                        <ArrowRight className="mt-[10px] size-[14px] shrink-0 text-ink-faint transition-[color,translate] duration-160 ease-calm group-hover:translate-x-[2px] group-hover:text-ink" />
                      </Link>
                    ) : (
                      <div className="flex items-start gap-3 rounded-[16px] border border-line bg-surface px-3 py-3">
                        {content}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </div>

      {/* The proposal, then the teacher's decision. */}
      {main && (
        <aside
          aria-label="Next step"
          className="t-reveal flex flex-col self-start rounded-[20px] bg-surface-sunk/70 p-5 lg:col-span-5"
          style={at(1)}
        >
          <h3 className="text-[13px] font-semibold text-ink-soft">Next step it proposes</h3>
          <div className="mt-3 flex items-start gap-3">
            <TopicTile topicId={main.topicId} className="size-12 rounded-[14px]" />
            <div className="min-w-0">
              <p className="text-[21px] leading-[1.15] font-[620] tracking-[-0.02em] text-ink">{titleOf(main.topicId)}</p>
              <p className="mt-[6px] text-[13px] leading-[1.5] text-ink-soft">{read(main.why)}</p>
            </div>
          </div>

          <div className="mt-5 border-t border-line pt-4">
            <h3 className="text-[15px] font-semibold text-ink">You decide</h3>
            {chosen ? (
              <p role="status" className="t-fade mt-2 flex items-start gap-2 text-[13.5px] leading-[1.5] font-semibold text-ink">
                <Check className="mt-[2px] size-4 shrink-0 text-heat-right" />
                You chose {titleOf(chosen).replace(/^./, (c) => c.toLowerCase())}. The class is on it now.
              </p>
            ) : ignored ? (
              <p role="status" className="t-fade mt-2 text-[13.5px] leading-[1.5] text-ink-soft">
                You ignored this recommendation. Nothing changed.{" "}
                <button
                  type="button"
                  onClick={() => setIgnored(false)}
                  className="font-semibold text-ink underline underline-offset-2"
                >
                  Undo
                </button>
              </p>
            ) : (
              <p className="mt-1 text-[13px] leading-[1.5] text-ink-soft">Nothing changes in class until you pick one.</p>
            )}

            {!decided && (
              <div className="mt-4 space-y-2">
                <button
                  type="button"
                  onClick={() => apply(main.topicId)}
                  disabled={applying.pending}
                  className={`${buttonPrimary} w-full`}
                >
                  {applying.pending ? "Applying…" : titleOf(main.topicId)}
                </button>
                {alternatives.map((option) => (
                  <button
                    key={option.topicId}
                    type="button"
                    onClick={() => apply(option.topicId)}
                    disabled={applying.pending}
                    title={read(option.why)}
                    className={`${buttonSecondary} h-auto min-h-11 w-full justify-start rounded-[14px] py-2 pr-3 pl-2 text-left`}
                  >
                    <TopicTile topicId={option.topicId} className="size-7 rounded-[9px]" />
                    <span className="min-w-0 flex-1">
                      <span className="block">{titleOf(option.topicId)}</span>
                      <span className="line-clamp-1 block text-[12px] font-medium text-ink-soft">{read(option.why)}</span>
                    </span>
                  </button>
                ))}
                <button type="button" onClick={() => setIgnored(true)} disabled={applying.pending} className={`${buttonQuiet} w-full`}>
                  Ignore for now
                </button>
              </div>
            )}
            {applying.error && (
              <div className="mt-3">
                <InlineError>{applying.error}</InlineError>
              </div>
            )}
          </div>
        </aside>
      )}
    </div>
  );
}
