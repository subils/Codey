/* Teacher view. Spec: docs/PLAN.md (phases 3 and 4) and lib/contracts.ts. */

"use client";

import { forwardRef, useEffect, useId, useImperativeHandle, useRef, useState } from "react";

import {
  CLASS_HINT_MAX_LENGTH,
  SendClassHintInput,
  type ClassHint,
  type ClassHintSource,
  type ClassStudent,
  type SessionProblem,
  type StudentRef,
  type StudentState,
} from "@/lib/contracts";
import { problemTitleFor } from "@/lib/teacher/aggregate";
import { useTeacherData } from "@/lib/teacher/teacher-data-provider";
import { useAction } from "@/lib/teacher/use-action";

import { AutoTextarea } from "./auto-textarea";
import { Check, ClassIcon, Close, Pencil, Redo, Send, Spark } from "./icons";
import { StatusCharacter } from "./status-character";
import { Collapse, buttonPrimary, buttonQuiet, buttonSecondary } from "./ui";

export const hintTime = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" });

/** Text checks of the send contract; the server checks the ids (and the solution guard). */
const HintText = SendClassHintInput.omit({ studentId: true });

const firstName = (name: string) => name.split(" ")[0] ?? name;

export type HintComposerHandle = {
  /** Opens the composer in a mode and moves focus into it (used by "Send a hint" buttons). */
  start: (mode?: ClassHintSource) => void;
};

type HintComposerProps = {
  problemId: string;
  /** null = the whole class; otherwise a personal hint to this student. */
  student: StudentRef | null;
  /** Students who will receive a class-wide hint (for the button label). */
  classSize?: number;
};

/**
 * Writes one hint, to the whole class or to one student, on one problem.
 * The teacher picks "Draft with AI" (the AI drafts from the lines the class,
 * or that student, misses) or "Write my own"; either way the text is
 * editable and nothing leaves until the send button is pressed. The AI never
 * sends anything by itself, and the server rejects a hint that gives a line
 * of the solution away.
 */
export const HintComposer = forwardRef<HintComposerHandle, HintComposerProps>(function HintComposer(
  { problemId, student, classSize = 0 },
  ref,
) {
  const { actions } = useTeacherData();
  const [mode, setMode] = useState<ClassHintSource | null>(null);
  const [text, setText] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);
  const [sentNotice, setSentNotice] = useState<string | null>(null);
  const [draft, drafting, resetDraft] = useAction(actions.draftClassHint);
  const [send, sending, resetSend] = useAction(actions.sendClassHint);
  const fieldId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const fieldWrapRef = useRef<HTMLDivElement>(null);

  const who = student ? firstName(student.name) : null;
  const open = mode !== null;

  const focusField = () => {
    // After the collapse has started opening, so the scroll lands on the final layout.
    window.setTimeout(() => fieldWrapRef.current?.querySelector("textarea")?.focus({ preventScroll: true }), 60);
  };

  async function runDraft() {
    setLocalError(null);
    setSentNotice(null);
    resetSend();
    const result = await draft(problemId, student?.id);
    if (result) {
      setText(result.text);
      // The draft's words fade in where the shimmer was (the field itself does not blink).
      const field = fieldWrapRef.current?.querySelector("textarea");
      if (field && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
        field.animate([{ color: "rgb(22 22 22 / 0)" }, { color: "rgb(22 22 22)" }], {
          duration: 320,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        });
      }
      focusField();
    }
  }

  function start(next: ClassHintSource = "ai") {
    setMode(next);
    setSentNotice(null);
    setLocalError(null);
    resetSend();
    rootRef.current?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "nearest" });
    if (next === "ai") void runDraft();
    else focusField();
  }

  useImperativeHandle(ref, () => ({ start }));

  function discard() {
    setMode(null);
    setText("");
    setLocalError(null);
    resetDraft();
    resetSend();
  }

  async function onSend() {
    if (!mode) return;
    setSentNotice(null);
    const parsed = HintText.safeParse({ problemId, text, source: mode });
    if (!parsed.success) {
      setLocalError(parsed.error.issues[0]?.message ?? "Check the hint.");
      return;
    }
    const hint = await send(student ? { ...parsed.data, studentId: student.id } : parsed.data);
    if (hint) {
      const at = hintTime.format(new Date(hint.createdAt));
      setSentNotice(
        student
          ? `Sent to ${student.name} at ${at}. Only ${who} sees it.`
          : `Sent to all ${classSize} students at ${at}.`,
      );
      setMode(null);
      setText("");
      resetDraft();
    }
  }

  const error = localError ?? sending.error ?? (mode === "ai" ? drafting.error : null);
  const over = text.length > CLASS_HINT_MAX_LENGTH;
  const isDrafting = mode === "ai" && drafting.pending;
  const sendLabel = student ? `Send to ${who}` : `Send to all ${classSize} students`;

  return (
    <div ref={rootRef} className="scroll-mt-6">
      {/* Choose how to start. Stays visible while editing, with the current choice marked. */}
      <div role="group" aria-label={student ? `Hint for ${student.name}` : "Hint for the whole class"} className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => (mode === "ai" ? runDraft() : start("ai"))}
          disabled={drafting.pending || sending.pending}
          aria-pressed={mode === "ai"}
          className={`${buttonSecondary} min-w-[148px] aria-pressed:border-ink aria-pressed:shadow-[inset_0_0_0_1px_var(--color-ink)]`}
        >
          {mode === "ai" && !drafting.pending ? <Redo className="size-4" /> : <Spark className="size-4" />}
          {isDrafting ? "Drafting…" : mode === "ai" ? "Draft again" : "Draft with AI"}
        </button>
        <button
          type="button"
          onClick={() => {
            if (mode === "teacher") return focusField();
            setText("");
            resetDraft();
            start("teacher");
          }}
          disabled={sending.pending}
          aria-pressed={mode === "teacher"}
          className={`${buttonSecondary} aria-pressed:border-ink aria-pressed:shadow-[inset_0_0_0_1px_var(--color-ink)]`}
        >
          <Pencil className="size-4" />
          Write my own
        </button>
      </div>

      {/* Idle line: what the AI starts from, or the last send. Fixed height: nothing moves. */}
      <Collapse open={!open}>
        <p role="status" className="mt-2 flex min-h-5 items-center gap-[6px] text-[12.5px] leading-[1.45] text-ink-soft">
          {sentNotice ? (
            <span className="t-fade flex items-center gap-[6px] font-semibold text-ink">
              <Check className="size-[14px] text-heat-right" />
              {sentNotice}
            </span>
          ) : student ? (
            `The AI drafts from ${who}'s own lines on this problem. You edit it before sending.`
          ) : (
            "The AI drafts from the lines this class misses most. You edit it before sending."
          )}
        </p>
      </Collapse>

      <Collapse open={open}>
        <div className="pt-3">
          <div className="mb-2 flex items-center justify-between gap-3">
            <label htmlFor={fieldId} className="text-[13px] font-semibold text-ink">
              {mode === "ai" ? "AI draft · edit it as you like" : student ? `Your hint for ${who}` : "Your hint"}
            </label>
            <button type="button" onClick={discard} disabled={sending.pending} className={`${buttonQuiet} -mr-2 h-8 px-2`}>
              <Close className="size-[14px]" />
              Discard
            </button>
          </div>

          <div ref={fieldWrapRef} className="relative">
            <AutoTextarea
              id={fieldId}
              value={text}
              onChange={(event) => {
                setText(event.target.value);
                setLocalError(null);
              }}
              readOnly={isDrafting}
              minRows={3}
              maxRows={9}
              maxLength={CLASS_HINT_MAX_LENGTH + 40}
              placeholder={
                isDrafting
                  ? ""
                  : mode === "ai"
                    ? "Press “Draft again” for another suggestion, or type here."
                    : student
                      ? `e.g. Look at your third line: which value does i take last?`
                      : "e.g. Say out loud every value your loop variable takes. Which is the last one?"
              }
              aria-invalid={error ? true : undefined}
              aria-busy={isDrafting || undefined}
            />
            {isDrafting && (
              <span aria-hidden="true" className="pointer-events-none absolute inset-x-4 top-[15px] space-y-[9px]">
                <span className="t-shimmer block h-3 w-[92%] rounded-full" />
                <span className="t-shimmer block h-3 w-[78%] rounded-full" />
                <span className="t-shimmer block h-3 w-[54%] rounded-full" />
              </span>
            )}
          </div>

          {/* One fixed line for errors, progress and the counter: messages never push the button. */}
          <div className="mt-[6px] flex min-h-5 items-start justify-between gap-3 text-[12.5px] leading-[1.45]">
            <div className="min-w-0" aria-live="polite">
              {error ? (
                <p role="alert" className="t-fade font-medium text-[#A3330B]">
                  {drafting.notAvailable && mode === "ai" ? "AI drafts are not available yet. Write your own for now." : error}
                </p>
              ) : isDrafting ? (
                <p className="t-fade text-ink-soft">
                  {student ? `Reading ${who}'s lines…` : "Reading the lines the class misses…"}
                </p>
              ) : null}
            </div>
            <span className={`shrink-0 tabular-nums ${over ? "font-semibold text-[#A3330B]" : "text-ink-faint"}`}>
              {text.length}/{CLASS_HINT_MAX_LENGTH}
            </span>
          </div>

          <button
            type="button"
            onClick={onSend}
            disabled={sending.pending || isDrafting || text.trim().length === 0}
            className={`${buttonPrimary} mt-2 w-full`}
          >
            <Send className="size-4" />
            {sending.pending ? "Sending…" : sendLabel}
          </button>
        </div>
      </Collapse>
    </div>
  );
});

/**
 * Hints already sent, newest first, each labelled "Whole class" or with the
 * student it went to. Hints that arrive while the list is on screen rise in;
 * the ones already there do not move.
 */
export function HintHistory({
  hints,
  students,
  problems,
  showProblem = false,
  emptyText,
}: {
  hints: readonly ClassHint[];
  students: readonly (ClassStudent | StudentRef)[];
  problems?: readonly Pick<SessionProblem, "id" | "title">[];
  showProblem?: boolean;
  emptyText?: string;
}) {
  const [initial] = useState(() => new Set(hints.map((h) => h.id)));
  const byId = new Map(students.map((s) => [s.id, s]));

  if (hints.length === 0) {
    return emptyText ? <p className="text-[13px] text-ink-soft">{emptyText}</p> : null;
  }

  return (
    <ul className="space-y-2">
      {hints.map((hint) => {
        const student = hint.studentId ? byId.get(hint.studentId) : null;
        const state: StudentState = student && "state" in student ? (student as ClassStudent).state : "working";
        return (
          <li
            key={hint.id}
            className={`flex gap-3 rounded-[14px] bg-surface-sunk/60 px-3 py-[10px] ${initial.has(hint.id) ? "" : "t-reveal"}`}
          >
            {hint.studentId ? (
              <StatusCharacter state={state} size={26} className="mt-[1px] shrink-0" />
            ) : (
              <span className="mt-[1px] grid size-[26px] shrink-0 place-items-center rounded-full bg-ink text-surface">
                <ClassIcon className="size-[15px]" />
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-x-[6px] text-[12px] leading-[1.4] text-ink-soft">
                <span className="font-semibold text-ink">
                  {hint.studentId ? `To ${student?.name ?? "one student"}` : "Whole class"}
                </span>
                {showProblem && problems && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">{problemTitleFor(hint.problemId, problems)}</span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{hintTime.format(new Date(hint.createdAt))}</span>
                <span aria-hidden="true">·</span>
                <span>{hint.source === "ai" ? "AI draft, sent by you" : "Your words"}</span>
              </p>
              <p className="mt-[3px] text-[13.5px] leading-[1.5] text-pretty text-ink">{hint.text}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/** Opens a composer from the URL hash (#hint-<problemId>), e.g. from the Students list. */
export function useHintHash(onHint: (problemId: string) => void) {
  const latest = useRef(onHint);
  useEffect(() => {
    latest.current = onHint;
  });
  useEffect(() => {
    const read = () => {
      const match = /^#hint-(.+)$/.exec(window.location.hash);
      if (match) latest.current(decodeURIComponent(match[1]));
    };
    // After the first paint, so the composer is mounted and the scroll lands right.
    const id = window.setTimeout(read, 120);
    window.addEventListener("hashchange", read);
    return () => {
      window.clearTimeout(id);
      window.removeEventListener("hashchange", read);
    };
  }, []);
}
