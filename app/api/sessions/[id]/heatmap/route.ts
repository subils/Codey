import { fail, ok } from "@/lib/api-response";
import { Uuid, type HeatmapData } from "@/lib/contracts";
import { buildHeatmapData } from "@/lib/heatmap";
import { routeError } from "@/lib/route-errors";
import { requireTeacher } from "@/lib/session";

/**
 * GET /api/sessions/[id]/heatmap
 * The live picture of the class, polled by the dashboard every 3 s. No AI:
 * buildHeatmapData() (lib/heatmap.ts) is the same builder the AI
 * recommendations read, so both always describe the class the same way.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const denied = await requireTeacher();
    if (denied) return denied;

    const { id } = await params;
    if (!Uuid.safeParse(id).success) return fail("Unknown session.", 404);

    const heatmap = await buildHeatmapData(id);
    if (!heatmap) return fail("Unknown session.", 404);

    return ok<HeatmapData>(heatmap);
  } catch (error) {
    return routeError(error, "sessions/heatmap");
  }
}
