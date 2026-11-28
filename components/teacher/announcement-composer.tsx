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

/** Two short chips; one tap fills the full message, nothing goes out until Send. */
const QUICK = [
  { label: "5 min left", text: "Class ends in 5 minutes." },
  { label: "Eyes on the board", text: "Look at the board, please." },
] as const;

/**
 * "Message to the class": a short announcement every student sees on top of
 * their screen, wherever they are in the worksheet (POST
 * /api/sessions/[id]/announcements). Quick phrases fill the field, a counter
 * keeps it short, and the last messages stay listed with their time.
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
      className="rounded-[18px] border border-line bg-surface px-4 py-3 shadow-soft"
    >
      <div className="flex items-center gap-[10px]">
        <span className="grid size-7 shrink-0 place-items-center rounded-[9px] bg-ink text-surface">
          <Megaphone className="size-[15px]" />
        </span>
        <h3 id={`${fieldId}-title`} className="min-w-0 text-[14px] font-semibold text-ink">
          Message to the class
        </h3>
      </div>
      <p className="mt-1 text-[12px] leading-[1.4] text-ink-soft">Shows on top of every student&apos;s screen.</p>

      <div role="group" aria-label="Quick messages" className="mt-[10px] flex gap-[6px]">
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
            className="truncate rounded-full border border-line bg-surface px-[9px] py-[3px] text-[11.5px] font-medium text-ink-soft transition-[border-color,background-color,color] duration-160 ease-calm hover:border-ink-faint hover:text-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-surface"
          >
            {q.label}
          </button>
        ))}
      </div>

      <form
        className="mt-[10px]"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <label htmlFor={fieldId} className="sr-only">
          Message to the class
        </label>
        <AutoTextarea
          ref={fieldRef}
          id={fieldId}
          value={text}
          minRows={1}
          maxRows={3}
          maxLength={ANNOUNCEMENT_MAX_LENGTH}
          placeholder="Write a short message…"
          aria-describedby={countId}
          aria-invalid={error ? true : undefined}
          onChange={(event) => {
            setText(event.target.value);
            if (error) setError(null);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
              event.preventDefault();
              void submit();
            }
          }}
          className="py-[9px]! text-[13.5px]"
        />
        <div className="mt-[8px] flex items-center justify-between gap-3">
          <p id={countId} className={`text-[12px] tabular-nums ${left < 20 ? "text-[#C2410C]" : "text-ink-faint"}`}>
            {left} left
          </p>
          <button
            type="submit"
            disabled={sending.pending || text.trim().length === 0}
            className={`${buttonPrimary} h-9 min-w-[128px] px-4 text-[13px]`}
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
        <Collapse open={Boolean(error || sending.error)}>
          <div className="pt-2">
            <InlineError>{error ?? sending.error ?? ""}</InlineError>
          </div>
        </Collapse>
      </form>

      <p className="sr-only" role="status" aria-live="polite">
        {sentAt ? "Message sent to the whole class." : ""}
      </p>

      <Collapse open={recent.length > 0}>
        <div className="mt-3 border-t border-line pt-[10px]">
          <h4 className="text-[11.5px] font-semibold tracking-[0.02em] text-ink-soft uppercase">Sent in this session</h4>
          <ul className="mt-[6px] space-y-[4px]">
            {recent.slice(0, 2).map((a) => (
              <li key={a.id} className="t-fade flex items-baseline gap-2 text-[12.5px] leading-[1.45]">
                <span className="shrink-0 font-medium text-ink-faint tabular-nums">{time.format(new Date(a.createdAt))}</span>
                <span className="min-w-0 text-ink">{a.text}</span>
              </li>
            ))}
          </ul>
        </div>
      </Collapse>
    </section>
  );
}
