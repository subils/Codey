import { ok } from "@/lib/api-response";
import type { Topic, TopicsData } from "@/lib/contracts";
import { routeError } from "@/lib/route-errors";
import { requireTeacher } from "@/lib/session";
import { getSupabase } from "@/lib/supabase/server";

/**
 * GET /api/topics
 * The session topics (variables, conditionals, loops) in teaching order.
 */
export async function GET() {
  try {
    const denied = await requireTeacher();
    if (denied) return denied;

    const { data, error } = await getSupabase()
      .from("topics")
      .select("id, name, position")
      .order("position", { ascending: true })
      .returns<Topic[]>();
    if (error) throw error;

    return ok<TopicsData>(data);
  } catch (error) {
    return routeError(error, "topics");
  }
}
