/* Teacher view. Spec: docs/PLAN.md (phases 3 and 4) and lib/contracts.ts. */

"use client";

import { useEffect, useId, useRef, useState } from "react";

import { ANNOUNCEMENT_MAX_LENGTH, SendAnnouncementInput } from "@/lib/contracts";
import { useTeacherData } from "@/lib/teacher/teacher-data-provider";
import { useAction } from "@/lib/teacher/use-action";

import { AutoTextarea } from "./auto-textarea";
import { Check, Megaphone } from "./icons";
import { Collapse, InlineError, buttonPrimary } from "./ui";

const time = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" });

/** One tap fills the full message; nothing goes out until the teacher presses Send. */
const QUICK = [
  { label: "5 min left", text: "Class ends in 5 minutes." },
  { label: "2 min left", text: "2 minutes left!" },
  { label: "Eyes on the board", text: "Look at the board, please." },
  { label: "Save your work", text: "Save your work: we're moving on." },
] as const;

/**
 * "Message to the class" on the Students screen: a short announcement every
 * student sees on top of their screen, wherever they are in the worksheet
 * (POST /api/sessions/[id]/announcements). Full width, above the list: what
 * it is on the left; the field, Send, quick phrases and a counter on the
 * right; the session's messages below with their time.
 */
export function AnnouncementComposer() {
  const { heatmap, actions } = useTeacherData();
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sentAt, setSentAt] = useState<string | null>(null);
  const [send, sending] = useAction(actions.sendAnnouncement);
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const fieldId = useId();
  const countId = useId();

  // "Sent" fades back to the button after a moment.
  useEffect(() => {
    if (!sentAt) return;
    const timer = setTimeout(() => setSentAt(null), 2600);
    return () => clearTimeout(timer);
  }, [sentAt]);

  const recent = heatmap?.announcements.slice(0, 3) ?? [];
  const left = ANNOUNCEMENT_MAX_LENGTH - text.trim().length;

  async function submit() {
    const parsed = SendAnnouncementInput.safeParse({ text });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check the message.");
      fieldRef.current?.focus();
      return;
    }
    setError(null);
    const done = await send(parsed.data.text);
    if (done) {
      setText("");
      setSentAt(done.createdAt);
    }
  }

  return (
    <section
      aria-labelledby={`${fieldId}-title`}
      className="mb-6 rounded-card border border-line bg-surface px-5 py-5 shadow-soft sm:px-6"
    >
      <div className="grid gap-x-8 gap-y-4 lg:grid-cols-[minmax(0,240px)_minmax(0,1fr)]">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-[12px] bg-ink text-surface">
            <Megaphone className="size-[19px]" />
          </span>
          <div className="min-w-0">
            <h2 id={`${fieldId}-title`} className="text-[15px] font-semibold tracking-[-0.01em] text-ink">
              Message to the class
            </h2>
            <p className="mt-1 text-[13px] leading-[1.5] text-ink-soft">
              Everyone sees it on top of their screen, wherever they are in the worksheet.
            </p>
          </div>
        </div>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
        >
          <div className="flex items-start gap-3">
            <label htmlFor={fieldId} className="sr-only">
              Message to the class
            </label>
            <div className="min-w-0 flex-1">
              <AutoTextarea
                ref={fieldRef}
                id={fieldId}
                value={text}
                minRows={1}
                maxRows={3}
                maxLength={ANNOUNCEMENT_MAX_LENGTH}
                placeholder="Write a short message for everyone…"
                aria-describedby={countId}
                aria-invalid={error ? true : undefined}
                onChange={(event) => {
                  setText(event.target.value);
                  if (error) setError(null);
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    void submit();
                  }
                }}
              />
            </div>
            <button
              type="submit"
              disabled={sending.pending || text.trim().length === 0}
              className={`${buttonPrimary} min-w-[152px] shrink-0`}
            >
              {/* Same width in every state: the label swaps, the button never resizes. */}
              {sending.pending ? (
                "Sending…"
              ) : sentAt ? (
                <span className="t-fade inline-flex items-center gap-[6px]">
                  <Check className="size-4" /> Sent
                </span>
              ) : (
                <span className="inline-flex items-center gap-[6px]">
                  <Megaphone className="size-4" /> Send to all
                </span>
              )}
            </button>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <div role="group" aria-label="Quick messages" className="flex flex-wrap gap-[6px]">
              {QUICK.map((q) => (
                <button
                  key={q.label}
                  type="button"
                  title={q.text}
                  aria-label={q.text}
                  aria-pressed={text.trim() === q.text}
                  onClick={() => {
                    setText(q.text);
                    setError(null);
                    fieldRef.current?.focus();
                  }}
                  className="rounded-full border border-line bg-surface px-[11px] py-[5px] text-[12.5px] font-medium text-ink-soft transition-[border-color,background-color,color] duration-160 ease-calm hover:border-ink-faint hover:text-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-surface"
                >
                  {q.label}
                </button>
              ))}
            </div>
            <p id={countId} className={`text-[12px] tabular-nums ${left < 20 ? "text-[#C2410C]" : "text-ink-faint"}`}>
              {left} left · Enter to send
            </p>
          </div>

          <Collapse open={Boolean(error || sending.error)}>
            <div className="pt-2">
              <InlineError>{error ?? sending.error ?? ""}</InlineError>
            </div>
          </Collapse>
        </form>
      </div>

      <p className="sr-only" role="status" aria-live="polite">
        {sentAt ? "Message sent to the whole class." : ""}
      </p>

      <Collapse open={recent.length > 0}>
        <div className="mt-4 flex flex-wrap items-baseline gap-x-5 gap-y-2 border-t border-line pt-3">
          <h3 className="text-[12px] font-semibold tracking-[0.02em] text-ink-soft uppercase">Sent in this session</h3>
          <ul className="flex flex-wrap gap-x-5 gap-y-1">
            {recent.map((a) => (
              <li key={a.id} className="t-fade flex items-baseline gap-2 text-[13px] leading-[1.45]">
                <span className="font-medium text-ink-faint tabular-nums">{time.format(new Date(a.createdAt))}</span>
                <span className="text-ink">{a.text}</span>
              </li>
            ))}
          </ul>
        </div>
      </Collapse>
    </section>
  );
}
