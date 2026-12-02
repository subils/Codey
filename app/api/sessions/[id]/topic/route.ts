import { selectProblems } from "@/lib/ai/select-problems";
import { fail, ok } from "@/lib/api-response";
import { ChangeTopicInput, Uuid, type ChangeTopicData } from "@/lib/contracts";
import { firstIssue, readJson, routeError } from "@/lib/route-errors";
import { requireSessionAccess } from "@/lib/session";
import { getSupabase } from "@/lib/supabase/server";
import {
  loadSelectionInput,
  loadSessionState,
  loadSessionSummary,
  loadTopic,
  storeSessionProblems,
} from "@/lib/teacher/sessions";
import { appendablePicks, planTopicSwitch } from "@/lib/teacher/topic-switch";

export const maxDuration = 60;

/**
 * POST /api/sessions/[id]/topic { topicId }
 * Moves the class to another topic WITHOUT closing the session (rules in
 * lib/teacher/topic-switch.ts): same topic → nothing; a topic that already
 * has problems in the session → only topic_id; a new topic → the AI picks
 * problems of that topic, appended after the last position, then topic_id.
 * The AI runs before any write, so if it fails nothing changes.
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    if (!Uuid.safeParse(id).success) return fail("Unknown session.", 404);
    const denied = await requireSessionAccess(id);
    if (denied) return denied;

    const body = await readJson(request);
    if (body === null) return fail("Send the topic as JSON.", 400);
    const parsed = ChangeTopicInput.safeParse(body);
    if (!parsed.success) return fail(firstIssue(parsed.error), 400);
    const { topicId } = parsed.data;

    const [session, topic] = await Promise.all([loadSessionState(id), loadTopic(topicId)]);
    if (!session) return fail("Unknown session.", 404);
    if (!topic) return fail("Unknown topic.", 404);

    const plan = planTopicSwitch(session, topicId);
    if (plan.kind === "rejected") return fail(plan.error, plan.status);

    if (plan.kind === "append") {
      const pick = await selectProblems(await loadSelectionInput(session.classId, topic, plan.alreadyInSession));
      const picks = appendablePicks(pick.problems, plan.alreadyInSession);
      if (picks.length > 0) {
        try {
          await storeSessionProblems(id, picks, plan.firstPosition);
        } catch (error) {
          // Primary key (session, problem): another switch to this topic won the race.
          if ((error as { code?: string }).code === "23505") {
            return fail("The topic was changed at the same time. Reload and try again.", 409);
          }
          throw error;
        }
      }
    }

    if (plan.kind !== "unchanged") {
      const { error } = await getSupabase().from("sessions").update({ topic_id: topicId }).eq("id", id).eq("status", "active");
      if (error) throw error;
    }

    const summary = await loadSessionSummary(id);
    if (!summary) return fail("Unknown session.", 404);
    return ok<ChangeTopicData>(summary);
  } catch (error) {
    return routeError(error, "sessions/topic");
  }
}
