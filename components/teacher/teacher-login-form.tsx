/* Teacher view (owner: Alex). Spec: docs/PLAN.md (phases 3 and 4) and lib/contracts.ts. */

"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { API, TeacherLoginInput, type TeacherLoginData } from "@/lib/contracts";
import { apiRequest, errorMessage } from "@/lib/teacher/api-client";

import { ArrowRight } from "./icons";
import { Collapse, InlineError, buttonPrimary } from "./ui";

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
          className="mt-2 h-12 w-full rounded-button border border-line bg-surface px-4 font-mono text-[18px] tracking-[0.3em] text-ink outline-none transition-[border-color,box-shadow] duration-160 ease-calm focus:border-ink focus:shadow-[0_0_0_3px_rgb(22_22_22/0.08)] aria-invalid:border-heat-wrong"
        />
        {/* The error opens in height (never a jump of the button below). */}
        <Collapse open={Boolean(error)} id="teacher-pin-error">
          <div className="pt-2">{error && <InlineError>{error}</InlineError>}</div>
        </Collapse>
      </div>
      <button type="submit" disabled={pending || pin.trim().length === 0} className={`${buttonPrimary} w-full`}>
        {pending ? "Checking…" : "Enter"}
        {!pending && <ArrowRight className="size-4 transition-[translate] duration-160 ease-calm" />}
      </button>
    </form>
  );
}
