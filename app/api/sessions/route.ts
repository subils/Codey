import { selectProblems } from "@/lib/ai/select-problems";
import { fail, ok } from "@/lib/api-response";
import { CreateSessionInput, type CreateSessionData } from "@/lib/contracts";
import { firstIssue, readJson, routeError } from "@/lib/route-errors";
import { requireClassAccess, requireTeacher } from "@/lib/session";
import { getSupabase } from "@/lib/supabase/server";
import {
  findActiveSessionId,
  loadClass,
  loadSelectionInput,
  loadSessionSummary,
  loadTopic,
  storeSessionProblems,
} from "@/lib/teacher/sessions";

export const maxDuration = 60;

const ACTIVE_SESSION_MESSAGE = "This class already has an active session. Close it first.";

/**
 * POST /api/sessions { classId, topicId }
 * Opens a session: the AI picks 3–5 problems of the topic from the bank,
 * using the class memory. The AI runs before any write, so a failed pick
 * leaves nothing behind.
 */
export async function POST(request: Request) {
  try {
    const denied = await requireTeacher();
    if (denied) return denied;

    const body = await readJson(request);
    if (body === null) return fail("Send the class and topic as JSON.", 400);

    const parsed = CreateSessionInput.safeParse(body);
    if (!parsed.success) return fail(firstIssue(parsed.error), 400);
    const { classId, topicId } = parsed.data;
    const noAccess = await requireClassAccess(classId);
    if (noAccess) return noAccess;

    const [cls, topic, activeId] = await Promise.all([
      loadClass(classId),
      loadTopic(topicId),
      findActiveSessionId(classId),
    ]);
    if (!cls) return fail("Unknown class.", 404);
    if (!topic) return fail("Unknown topic.", 404);
    // Checked before the AI call so a second click does not spend tokens.
    if (activeId) return fail(ACTIVE_SESSION_MESSAGE, 409);

    const pick = await selectProblems(await loadSelectionInput(classId, topic));

    const db = getSupabase();
    const { data: session, error } = await db
      .from("sessions")
      .insert({ class_id: classId, topic_id: topicId })
      .select("id")
      .single<{ id: string }>();
    // Unique index: another request opened a session in the meantime.
    if (error?.code === "23505") return fail(ACTIVE_SESSION_MESSAGE, 409);
    if (error) throw error;

    try {
      await storeSessionProblems(session.id, pick.problems);
    } catch (storeError) {
      // No transactions in supabase-js: undo the session so the class is not
      // left with an active session without problems.
      await db.from("sessions").delete().eq("id", session.id);
      throw storeError;
    }

    const summary = await loadSessionSummary(session.id);
    if (!summary) throw new Error(`Session ${session.id} vanished right after being created`);
    return ok<CreateSessionData>(summary, 201);
  } catch (error) {
    return routeError(error, "sessions");
  }
}
