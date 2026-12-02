import { recommend } from "@/lib/ai/recommend";
import type { CatalogMisconception, RecommendableProblem } from "@/lib/ai/recommendation";
import { fail, ok } from "@/lib/api-response";
import {
  RecommendationPayload,
  Uuid,
  type CreateRecommendationData,
  type ProblemType,
  type Topic,
  type TopicId,
} from "@/lib/contracts";
import { buildHeatmapData } from "@/lib/heatmap";
import { routeError } from "@/lib/route-errors";
import { requireSessionAccess } from "@/lib/session";
import { getSupabase } from "@/lib/supabase/server";
import { loadExerciseInfo } from "@/lib/teacher/sessions";

export const maxDuration = 60;

type ProblemRow = {
  id: string;
  topic_id: TopicId;
  type: ProblemType;
  title: string;
  difficulty: number;
  target_misconceptions: string[];
};
type CatalogRow = { code: string; topic_id: TopicId; concept: string; description: string };

/**
 * POST /api/sessions/[id]/recommendations — the AI reads the class and
 * proposes what to reinforce, which exercises to set and which topic could
 * come next, with reasons. It never decides: the teacher chooses with
 * PATCH /api/recommendations/[id]. Each call stores a new recommendation.
 */
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    if (!Uuid.safeParse(id).success) return fail("Unknown session.", 404);
    const denied = await requireSessionAccess(id);
    if (denied) return denied;

    const heatmap = await buildHeatmapData(id);
    if (!heatmap) return fail("Unknown session.", 404);

    const db = getSupabase();
    const [studentsRes, topicsRes, problemsRes, catalogRes] = await Promise.all([
      db.from("students").select("id").eq("class_id", heatmap.session.class.id).returns<{ id: string }[]>(),
      db.from("topics").select("id, name, position").order("position").returns<Topic[]>(),
      db
        .from("problems")
        .select("id, topic_id, type, title, difficulty, target_misconceptions")
        .order("topic_id")
        .order("position")
        .returns<ProblemRow[]>(),
      db.from("misconceptions").select("code, topic_id, concept, description").returns<CatalogRow[]>(),
    ]);
    for (const res of [studentsRes, topicsRes, problemsRes, catalogRes]) if (res.error) throw res.error;
    const studentIds = (studentsRes.data ?? []).map((s) => s.id);

    // Class memory across all topics: unresolved misconceptions per code.
    let classMemory: { code: string; studentCount: number }[] = [];
    if (studentIds.length > 0) {
      const { data, error } = await db
        .from("student_misconceptions")
        .select("student_id, misconception_code")
        .in("student_id", studentIds)
        .eq("resolved", false)
        .returns<{ student_id: string; misconception_code: string }[]>();
      if (error) throw error;
      const counts = new Map<string, number>();
      for (const row of data) counts.set(row.misconception_code, (counts.get(row.misconception_code) ?? 0) + 1);
      classMemory = [...counts.entries()].map(([code, studentCount]) => ({ code, studentCount }));
    }

    const problems: RecommendableProblem[] = (problemsRes.data ?? []).map((p) => ({
      id: p.id,
      topicId: p.topic_id,
      type: p.type,
      title: p.title,
      difficulty: p.difficulty,
      targetMisconceptions: p.target_misconceptions,
    }));
    const misconceptions: CatalogMisconception[] = (catalogRes.data ?? []).map((m) => ({
      code: m.code,
      topicId: m.topic_id,
      concept: m.concept,
      description: m.description,
    }));

    const payload = RecommendationPayload.parse(
      await recommend({
        heatmap,
        classSize: studentIds.length,
        classMemory,
        topics: topicsRes.data ?? [],
        problems,
        misconceptions,
      }),
    );

    const { data: row, error } = await db
      .from("recommendations")
      .insert({ session_id: id, payload })
      .select("id, session_id, created_at, chosen_topic_id")
      .single<{ id: string; session_id: string; created_at: string; chosen_topic_id: TopicId | null }>();
    if (error) throw error;

    const exerciseInfo = await loadExerciseInfo(payload.exercises.map((e) => e.problemId));
    return ok<CreateRecommendationData>(
      {
        id: row.id,
        sessionId: row.session_id,
        createdAt: row.created_at,
        payload,
        chosenTopicId: row.chosen_topic_id,
        exerciseInfo,
      },
      201,
    );
  } catch (error) {
    return routeError(error, "sessions/recommendations");
  }
}
