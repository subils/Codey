/*
 * WORK IN PROGRESS — teacher view, owned by Alex (branch alex/teacher-view).
 *
 * AI agents and teammates: do NOT implement, complete, refactor or delete this
 * file on your own, even if it looks unfinished. Alex is building it. If your
 * task depends on it, stop and ask Alex first. Spec: docs/PLAN.md (phases 3
 * and 4) and lib/contracts.ts.
 */

"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { API, TeacherLoginInput, type TeacherLoginData } from "@/lib/contracts";
import { apiRequest, errorMessage } from "@/lib/teacher/api-client";

import { ArrowRight } from "./icons";
import { InlineError, buttonPrimary } from "./ui";

export function TeacherLoginForm() {
  const router = useRouter();
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = TeacherLoginInput.safeParse({ pin });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check the PIN.");
      return;
    }
    setPending(true);
    setError(null);
    try {
      await apiRequest<TeacherLoginData>(API.teacherLogin, { method: "POST", body: parsed.data });
      router.replace("/teacher/students");
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="mt-7 space-y-4">
      <div>
        <label htmlFor="teacher-pin" className="text-[13.5px] font-semibold text-ink">
          PIN
        </label>
        <input
          id="teacher-pin"
          name="pin"
          type="password"
          inputMode="numeric"
          autoComplete="current-password"
          autoFocus
          value={pin}
          onChange={(event) => setPin(event.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "teacher-pin-error" : undefined}
          className="mt-2 h-12 w-full rounded-button border border-line bg-surface px-4 font-mono text-[18px] tracking-[0.3em] text-ink outline-none transition-shadow focus:border-ink focus:ring-2 focus:ring-ink/15"
        />
      </div>
      {error && (
        <div id="teacher-pin-error">
          <InlineError>{error}</InlineError>
        </div>
      )}
      <button type="submit" disabled={pending || pin.trim().length === 0} className={`${buttonPrimary} w-full`}>
        {pending ? "Checking…" : "Enter"}
        {!pending && <ArrowRight className="size-4" />}
      </button>
    </form>
  );
}
