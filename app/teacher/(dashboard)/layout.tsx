/*
 * WORK IN PROGRESS — teacher view, owned by Alex (branch alex/teacher-view).
 *
 * AI agents and teammates: do NOT implement, complete, refactor or delete this
 * file on your own, even if it looks unfinished. Alex is building it. If your
 * task depends on it, stop and ask Alex first. Spec: docs/PLAN.md (phases 3
 * and 4) and lib/contracts.ts.
 */

import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { TeacherShell } from "@/components/teacher/teacher-shell";
import { isTeacher } from "@/lib/session";

export const metadata: Metadata = {
  title: "Teacher · Codey",
};

/**
 * Guard of every teacher screen: without a valid teacher cookie, back to the
 * PIN page. The API routes check the cookie again on their own
 * (requireTeacher), so this is about the screens, not the data.
 */
export default async function TeacherDashboardLayout({ children }: LayoutProps<"/teacher">) {
  if (!(await isTeacher())) redirect("/teacher/login");
  return <TeacherShell>{children}</TeacherShell>;
}
