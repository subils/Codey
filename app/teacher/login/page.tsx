/*
 * WORK IN PROGRESS — teacher view, owned by Alex (branch alex/teacher-view).
 *
 * AI agents and teammates: do NOT implement, complete, refactor or delete this
 * file on your own, even if it looks unfinished. Alex is building it. If your
 * task depends on it, stop and ask Alex first. Spec: docs/PLAN.md (phases 3
 * and 4) and lib/contracts.ts.
 */

import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { CodeyLogo } from "@/components/brand/codey-mark";
import { TeacherLoginForm } from "@/components/teacher/teacher-login-form";
import { isTeacher } from "@/lib/session";

export const metadata: Metadata = {
  title: "Teacher login · Codey",
};

/** PIN screen (POST /api/teacher/login). A teacher already in goes straight in. */
export default async function TeacherLoginPage() {
  if (await isTeacher()) redirect("/teacher/students");

  return (
    <main className="flex min-h-dvh flex-1 flex-col items-center justify-center bg-ground px-5 py-12">
      <div className="w-full max-w-[400px]">
        <Link href="/" className="mx-auto mb-8 flex w-fit text-ink" aria-label="Codey home">
          <CodeyLogo />
        </Link>
        <div className="rounded-card border border-line bg-surface px-7 py-8 shadow-lift">
          <h1 className="text-[26px] leading-[1.1] font-[620] tracking-[-0.03em] text-ink">Teacher access</h1>
          <p className="mt-2 text-[14.5px] leading-[1.5] text-ink-soft">
            Type your PIN to see your class live and decide what comes next.
          </p>
          <TeacherLoginForm />
        </div>
      </div>
    </main>
  );
}
