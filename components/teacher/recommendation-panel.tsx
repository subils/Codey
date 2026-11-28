/*
 * WORK IN PROGRESS — teacher view, owned by Alex (branch alex/teacher-view).
 *
 * AI agents and teammates: do NOT implement, complete, refactor or delete this
 * file on your own, even if it looks unfinished. Alex is building it. If your
 * task depends on it, stop and ask Alex first. Spec: docs/PLAN.md (phases 3
 * and 4) and lib/contracts.ts.
 */

"use client";

import { useState } from "react";

import type { HeatmapData, Recommendation, TopicId } from "@/lib/contracts";
import { topicVerdict, type Verdict } from "@/lib/teacher/aggregate";
import { useTeacherData } from "@/lib/teacher/teacher-data-provider";
import { TOPIC_LOOK } from "@/lib/teacher/topics";
import { useAction } from "@/lib/teacher/use-action";

import { Check, Spark } from "./icons";
import { Card, InlineError, Notice, buttonPrimary, buttonQuiet, buttonSecondary } from "./ui";

const VERDICT_TEXT: Record<Verdict, (topic: string) => string> = {
  stay: (topic) => `Stay on ${topic}`,
  advance: (topic) => `Advance to ${topic}`,
  review: (topic) => `Review ${topic}`,
};

/**
 * The AI's reading of the class (POST /api/sessions/[id]/recommendations):
 * where students fail most and whether to stay, advance or review. It
 * proposes; the teacher applies an option or ignores it.
 */
export function RecommendationPanel({ heatmap }: { heatmap: HeatmapData }) {
  const { recommendation, actions } = useTeacherData();
  const [ask, asking] = useAction(actions.requestRecommendation);

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4 sm:px-6">
        <div className="flex items-center gap-2">
          <Spark className="size-[18px] text-ink" />
          <h2 className="text-[16px] font-semibold text-ink">AI recommendation</h2>
          <span className="rounded-full bg-surface-sunk px-[9px] py-[2px] text-[11.5px] font-semibold text-ink-soft">
            You decide
          </span>
        </div>
        {recommendation && (
          <button type="button" onClick={() => ask()} disabled={asking.pending} className={buttonQuiet}>
            {asking.pending ? "Reading the class…" : "Ask again"}
          </button>
        )}
      </div>

      <div className="px-5 py-5 sm:px-6">
        {asking.notAvailable ? (
          <Notice title="Recommendation not available yet">
            The recommendation needs its API route, which is not ready. The heatmap below is live.
          </Notice>
        ) : recommendation ? (
          <RecommendationBody key={recommendation.id + recommendation.createdAt} recommendation={recommendation} heatmap={heatmap} />
        ) : (
          <div className="flex flex-wrap items-center gap-4">
            <p className="max-w-[52ch] flex-1 text-[14px] leading-[1.55] text-ink-soft">
              The AI reads the heatmap and the students&apos; memory, and tells you where the class fails most and
              whether to stay on this topic, advance or review another one.
            </p>
            <button type="button" onClick={() => ask()} disabled={asking.pending} className={buttonSecondary}>
              <Spark className="size-4" />
              {asking.pending ? "Reading the class…" : "Ask the AI"}
            </button>
          </div>
        )}
        {asking.error && !asking.notAvailable && (
          <div className="mt-3">
            <InlineError>{asking.error}</InlineError>
          </div>
        )}
      </div>
    </Card>
  );
}

function RecommendationBody({ recommendation, heatmap }: { recommendation: Recommendation; heatmap: HeatmapData }) {
  const { topics, actions } = useTeacherData();
  const [apply, applying] = useAction(actions.applyRecommendation);
  const [ignored, setIgnored] = useState(false);
  const { payload } = recommendation;
  const current = heatmap.session.topic.id;
  const total = heatmap.students.length;
  const misconceptionByCode = new Map(heatmap.misconceptions.map((m) => [m.code, m]));
  const problemTitle = (id: string) =>
    heatmap.problems.find((p) => p.id === id)?.title ?? id.replace(/^[a-z]+-/, "").replace(/-/g, " ");

  const [main, ...alternatives] = payload.nextTopics;
  const verdictOf = (topicId: TopicId) => topicVerdict(current, topicId, topics);
  const chosen = recommendation.chosenTopicId;

  return (
    <div className="space-y-6">
      <p className="max-w-[68ch] text-[16px] leading-[1.55] text-ink">{payload.summary}</p>

      {payload.reinforce.length > 0 && (
        <section aria-labelledby="struggle">
          <h3 id="struggle" className="text-[13.5px] font-semibold text-ink">
            Where they fail most
          </h3>
          <ul className="mt-3 grid gap-3 md:grid-cols-2">
            {payload.reinforce.map((item) => {
              const m = misconceptionByCode.get(item.misconceptionCode);
              return (
                <li key={item.misconceptionCode} className="rounded-[16px] border border-line px-4 py-3">
                  <p className="flex items-baseline justify-between gap-3">
                    <span className="text-[14px] font-semibold text-ink">{m?.concept ?? item.misconceptionCode}</span>
                    <span className="shrink-0 text-[13px] font-semibold text-ink tabular-nums">
                      {item.studentCount}
                      <span className="font-medium text-ink-faint"> / {total}</span>
                    </span>
                  </p>
                  {m && <p className="mt-1 text-[13px] leading-[1.5] text-ink-soft">{m.description}</p>}
                  <p className="mt-2 text-[12.5px] leading-[1.5] text-ink-soft">{item.why}</p>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {payload.exercises.length > 0 && (
        <section aria-labelledby="exercises">
          <h3 id="exercises" className="text-[13.5px] font-semibold text-ink">
            Exercises it suggests
          </h3>
          <ul className="mt-2 space-y-1 text-[13.5px] leading-[1.5]">
            {payload.exercises.map((e) => (
              <li key={e.problemId}>
                <span className="font-semibold text-ink">{problemTitle(e.problemId)}</span>{" "}
                <span className="text-ink-soft">— {e.why}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {main && (
        <section aria-labelledby="next" className="rounded-[20px] bg-surface-sunk/70 px-5 py-5">
          <h3 id="next" className="text-[13.5px] font-semibold text-ink-soft">
            Next step it proposes
          </h3>
          <TopicOption
            topicId={main.topicId}
            why={main.why}
            verdict={verdictOf(main.topicId)}
            primary
            chosen={chosen === main.topicId}
            disabled={applying.pending || ignored}
            onApply={() => apply(main.topicId)}
          />
          {alternatives.length > 0 && (
            <div className="mt-4 border-t border-line pt-3">
              <p className="text-[12.5px] font-medium text-ink-soft">Other options</p>
              {alternatives.map((option) => (
                <TopicOption
                  key={option.topicId}
                  topicId={option.topicId}
                  why={option.why}
                  verdict={verdictOf(option.topicId)}
                  chosen={chosen === option.topicId}
                  disabled={applying.pending || ignored}
                  onApply={() => apply(option.topicId)}
                />
              ))}
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-3">
            {chosen ? (
              <p role="status" className="flex items-center gap-2 text-[13.5px] font-semibold text-ink">
                <Check className="size-4" /> You chose {TOPIC_LOOK[chosen].label}. The class is on it now.
              </p>
            ) : ignored ? (
              <p role="status" className="text-[13.5px] text-ink-soft">
                You ignored this recommendation. Nothing changed.{" "}
                <button type="button" onClick={() => setIgnored(false)} className="font-semibold text-ink underline underline-offset-2">
                  Undo
                </button>
              </p>
            ) : (
              <button type="button" onClick={() => setIgnored(true)} className={buttonQuiet}>
                Ignore
              </button>
            )}
            {applying.pending && <span className="text-[13px] text-ink-soft">Applying…</span>}
          </div>
          {applying.error && (
            <div className="mt-2">
              <InlineError>{applying.error}</InlineError>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

function TopicOption({
  topicId,
  why,
  verdict,
  primary = false,
  chosen,
  disabled,
  onApply,
}: {
  topicId: TopicId;
  why: string;
  verdict: Verdict | null;
  primary?: boolean;
  chosen: boolean;
  disabled: boolean;
  onApply: () => void;
}) {
  const look = TOPIC_LOOK[topicId];
  const title = verdict ? VERDICT_TEXT[verdict](look.label) : look.label;
  return (
    <div className={`flex flex-wrap items-center gap-4 ${primary ? "mt-2" : "mt-3"}`}>
      <span aria-hidden="true" className="size-3 shrink-0 rounded-full" style={{ background: look.color }} />
      <div className="min-w-0 flex-1">
        <p className={`font-semibold tracking-[-0.01em] text-ink ${primary ? "text-[22px]" : "text-[15px]"}`}>{title}</p>
        <p className="mt-[2px] max-w-[60ch] text-[13px] leading-[1.5] text-ink-soft">{why}</p>
      </div>
      {chosen ? (
        <span className="flex items-center gap-1 text-[13px] font-semibold text-ink">
          <Check className="size-4" /> Applied
        </span>
      ) : (
        <button type="button" onClick={onApply} disabled={disabled} className={primary ? buttonPrimary : buttonSecondary}>
          Apply
        </button>
      )}
    </div>
  );
}
