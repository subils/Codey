/*
 * WORK IN PROGRESS — teacher view, owned by Alex (branch alex/teacher-view).
 *
 * AI agents and teammates: do NOT implement, complete, refactor or delete this
 * file on your own, even if it looks unfinished. Alex is building it. If your
 * task depends on it, stop and ask Alex first. Spec: docs/PLAN.md (phases 3
 * and 4) and lib/contracts.ts.
 */

"use client";

import { useId, useState } from "react";

import {
  CLASS_HINT_MAX_LENGTH,
  SendClassHintInput,
  type ClassHint,
  type ClassHintSource,
  type HeatmapProblem,
} from "@/lib/contracts";
import { useTeacherData } from "@/lib/teacher/teacher-data-provider";
import { useAction } from "@/lib/teacher/use-action";

import { Bulb, Pencil, Send, Spark } from "./icons";
import { Card, InlineError, buttonPrimary, buttonSecondary } from "./ui";

const timeFormat = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" });

const MODES: { value: ClassHintSource; label: string; icon: typeof Spark }[] = [
  { value: "ai", label: "AI suggestion", icon: Spark },
  { value: "teacher", label: "Write my own", icon: Pencil },
];

/**
 * A hint for the whole class on one problem. The teacher picks: an AI draft
 * built from the lines the class misses most, or their own words. Either way
 * the text is editable and nothing leaves until "Send to all students": the
 * AI never sends anything by itself. The server rejects a hint that gives a
 * line of the solution away.
 */
export function ClassHintPanel({ problem, sent }: { problem: HeatmapProblem; sent: ClassHint[] }) {
  const { actions, heatmap } = useTeacherData();
  const [mode, setMode] = useState<ClassHintSource>("ai");
  const [texts, setTexts] = useState<Record<ClassHintSource, string>>({ ai: "", teacher: "" });
  const [localError, setLocalError] = useState<string | null>(null);
  const [sentNotice, setSentNotice] = useState<string | null>(null);
  const [draft, drafting, resetDraft] = useAction(actions.draftClassHint);
  const [send, sending, resetSend] = useAction(actions.sendClassHint);
  const fieldId = useId();

  const text = texts[mode];
  const audience = heatmap?.students.length ?? 0;

  const setText = (value: string) => {
    setTexts((prev) => ({ ...prev, [mode]: value }));
    setLocalError(null);
    setSentNotice(null);
  };

  const switchMode = (next: ClassHintSource) => {
    setMode(next);
    setLocalError(null);
    resetSend();
  };

  async function onDraft() {
    setSentNotice(null);
    const result = await draft(problem.id);
    if (result) setTexts((prev) => ({ ...prev, ai: result.text }));
  }

  async function onSend() {
    setSentNotice(null);
    const parsed = SendClassHintInput.safeParse({ problemId: problem.id, text, source: mode });
    if (!parsed.success) {
      setLocalError(parsed.error.issues[0]?.message ?? "Check the hint.");
      return;
    }
    const hint = await send(parsed.data);
    if (hint) {
      setTexts((prev) => ({ ...prev, [mode]: "" }));
      resetDraft();
      setSentNotice(`Sent to ${audience} students at ${timeFormat.format(new Date(hint.createdAt))}.`);
    }
  }

  const error = localError ?? sending.error;

  return (
    <Card className="flex flex-col px-5 pt-4 pb-5">
      <div className="flex items-center gap-2">
        <Bulb className="size-[18px] text-ink" />
        <h2 className="text-[16px] font-semibold text-ink">Hint for the whole class</h2>
      </div>
      <p className="mt-1 text-[13px] leading-[1.5] text-ink-soft">
        Students see it on this problem. It guides them; it never gives a line of the solution.
      </p>

      {/* AI suggestion / Write my own */}
      <div role="group" aria-label="Who writes the hint" className="mt-4 grid grid-cols-2 gap-1 rounded-full bg-surface-sunk p-1">
        {MODES.map(({ value, label, icon: Icon }) => {
          const active = mode === value;
          return (
            <button
              key={value}
              type="button"
              aria-pressed={active}
              onClick={() => switchMode(value)}
              className={`flex h-9 items-center justify-center gap-[6px] rounded-full text-[13px] font-semibold transition-[background-color,color,box-shadow] duration-150 ${
                active ? "bg-surface text-ink shadow-[0_1px_3px_rgb(22_22_22/0.12)]" : "text-ink-soft hover:text-ink"
              }`}
            >
              <Icon className="size-[14px]" />
              {label}
            </button>
          );
        })}
      </div>

      {mode === "ai" && (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button type="button" onClick={onDraft} disabled={drafting.pending} className={buttonSecondary}>
            <Spark className="size-4" />
            {drafting.pending ? "Drafting…" : texts.ai ? "Draft again" : "Draft with AI"}
          </button>
          <span className="text-[12.5px] leading-[1.45] text-ink-soft">
            From the lines this class misses most. You edit it before sending.
          </span>
        </div>
      )}
      {mode === "ai" && drafting.error && (
        <div className="mt-2">
          <InlineError>
            {drafting.notAvailable
              ? "AI drafts are not available yet. Switch to “Write my own” for now."
              : drafting.error}
          </InlineError>
        </div>
      )}

      <label htmlFor={fieldId} className="mt-4 text-[13px] font-semibold text-ink">
        {mode === "ai" ? "Draft (editable)" : "Your hint"}
      </label>
      <textarea
        id={fieldId}
        value={text}
        onChange={(event) => setText(event.target.value)}
        rows={4}
        maxLength={CLASS_HINT_MAX_LENGTH + 40}
        placeholder={
          mode === "ai"
            ? "Press “Draft with AI” to get a suggestion here."
            : "e.g. Say out loud every value your loop variable takes. Which is the last one?"
        }
        aria-invalid={error ? true : undefined}
        className="mt-2 w-full resize-y rounded-[14px] border border-line bg-surface px-4 py-3 text-[14px] leading-[1.5] text-ink outline-none placeholder:text-ink-faint focus:border-ink focus:ring-2 focus:ring-ink/15"
      />
      <div className="mt-1 flex justify-end text-[12px] text-ink-faint tabular-nums">
        <span className={text.length > CLASS_HINT_MAX_LENGTH ? "font-semibold text-ink" : ""}>
          {text.length}/{CLASS_HINT_MAX_LENGTH}
        </span>
      </div>

      {error && <InlineError>{error}</InlineError>}
      {sentNotice && (
        <p role="status" className="text-[13px] font-medium text-ink">
          {sentNotice}
        </p>
      )}

      <button
        type="button"
        onClick={onSend}
        disabled={sending.pending || text.trim().length === 0}
        className={`${buttonPrimary} mt-3 w-full`}
      >
        <Send className="size-4" />
        {sending.pending ? "Sending…" : "Send to all students"}
      </button>

      {sent.length > 0 && (
        <section aria-labelledby={`${fieldId}-sent`} className="mt-5 border-t border-line pt-4">
          <h3 id={`${fieldId}-sent`} className="text-[13.5px] font-semibold text-ink">
            Already sent on this problem
          </h3>
          <ul className="mt-2 space-y-2">
            {sent.map((hint) => (
              <li key={hint.id} className="rounded-[12px] bg-surface-sunk/70 px-3 py-[10px]">
                <p className="text-[13.5px] leading-[1.5] text-ink">{hint.text}</p>
                <p className="mt-1 text-[11.5px] text-ink-soft">
                  {hint.source === "ai" ? "AI draft, sent by you" : "Written by you"} ·{" "}
                  {timeFormat.format(new Date(hint.createdAt))}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </Card>
  );
}
