/* Teacher view (owner: Alex). Spec: docs/PLAN.md (phases 3 and 4) and lib/contracts.ts. */

import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { CodeyLogo } from "@/components/brand/codey-mark";
import { TeacherAccess } from "@/components/teacher/teacher-access";
import { isTeacher } from "@/lib/session";

export const metadata: Metadata = {
  title: "Teacher login · Codey",
};

/**
 * The teacher's way in (components/teacher/teacher-access.tsx): create a
 * class (no PIN), come back to one with its code + teacher key, or the admin
 * PIN. A teacher already in goes straight to the dashboard, unless they come
 * to add another class (`?add=1`, from the class switcher).
 */
export default async function TeacherLoginPage({ searchParams }: PageProps<"/teacher/login">) {
  const { add } = await searchParams;
  if (!add && (await isTeacher())) redirect("/teacher/students");

  return (
    <main className="flex min-h-dvh flex-1 flex-col items-center justify-center bg-ground px-5 py-12">
      <div className="w-full max-w-[420px]">
        <Link href="/" className="mx-auto mb-8 flex w-fit text-ink" aria-label="Codey home">
          <CodeyLogo />
        </Link>
        <TeacherAccess />
        {add && (
          <Link href="/teacher/students" className="mx-auto mt-5 block w-fit text-[13.5px] font-semibold text-ink-soft hover:text-ink">
            Back to the dashboard
          </Link>
        )}
      </div>
    </main>
  );
}
