import { fail, ok } from "@/lib/api-response";
import {
  ChooseTopicInput,
  RecommendationPayload,
  Uuid,
  type ChooseTopicData,
  type TopicId,
} from "@/lib/contracts";
import { firstIssue, readJson, routeError } from "@/lib/route-errors";
import { requireSessionAccess, requireTeacher } from "@/lib/session";
import { getSupabase } from "@/lib/supabase/server";
import { loadExerciseInfo } from "@/lib/teacher/sessions";

type RecommendationRow = {
  id: string;
  session_id: string;
  created_at: string;
  payload: unknown;
  chosen_topic_id: TopicId | null;
};

/**
 * PATCH /api/recommendations/[id] { chosenTopicId } — the teacher's
 * decision. Any topic is allowed, not only the AI's proposals: the AI
 * proposes, the teacher decides.
 */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const denied = await requireTeacher();
    if (denied) return denied;

    const { id } = await params;
    if (!Uuid.safeParse(id).success) return fail("Unknown recommendation.", 404);

    const body = await readJson(request);
    if (body === null) return fail("Send the chosen topic as JSON.", 400);
    const parsed = ChooseTopicInput.safeParse(body);
    if (!parsed.success) return fail(firstIssue(parsed.error), 400);

    const db = getSupabase();
    // Only a recommendation of one of this teacher's sessions (admin: any).
    const { data: owner, error: ownerError } = await db
      .from("recommendations")
      .select("session_id")
      .eq("id", id)
      .maybeSingle<{ session_id: string }>();
    if (ownerError) throw ownerError;
    if (!owner) return fail("Unknown recommendation.", 404);
    if (await requireSessionAccess(owner.session_id)) return fail("Unknown recommendation.", 404);

    const { data: row, error } = await db
      .from("recommendations")
      .update({ chosen_topic_id: parsed.data.chosenTopicId })
      .eq("id", id)
      .select("id, session_id, created_at, payload, chosen_topic_id")
      .maybeSingle<RecommendationRow>();
    if (error) throw error;
    if (!row) return fail("Unknown recommendation.", 404);

    const payload = RecommendationPayload.parse(row.payload);
    return ok<ChooseTopicData>({
      id: row.id,
      sessionId: row.session_id,
      createdAt: row.created_at,
      payload,
      chosenTopicId: row.chosen_topic_id,
      exerciseInfo: await loadExerciseInfo(payload.exercises.map((e) => e.problemId)),
    });
  } catch (error) {
    return routeError(error, "recommendations");
  }
}
