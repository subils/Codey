import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { WrappedPresenter } from "@/components/wrapped/presenter";
import "@/components/wrapped/wrapped.css"; // also the backstage (shimmer, breathing cast)
import { Uuid } from "@/lib/contracts";
import { isTeacher } from "@/lib/session";
import { TeacherDataProvider } from "@/lib/teacher/teacher-data-provider";

export const metadata: Metadata = {
  title: "Wrapped · Codey",
};

/**
 * Codey Wrapped, teacher side: full screen, outside the dashboard shell, so
 * it can be projected. Opens right after "Close session" (and from the
 * session panel for a day after). The sample session id works with sample data.
 */
export default async function WrappedPage({ params }: { params: Promise<{ sessionId: string }> }) {
  if (!(await isTeacher())) redirect("/teacher/login");
  const { sessionId } = await params;
  if (!Uuid.safeParse(sessionId).success && sessionId !== "sample-session") notFound();
  return (
    <TeacherDataProvider>
      <WrappedPresenter sessionId={sessionId} />
    </TeacherDataProvider>
  );
}
