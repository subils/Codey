import { fail, ok } from "@/lib/api-response";
import { Uuid, type HeatmapData } from "@/lib/contracts";
import { buildHeatmapData } from "@/lib/heatmap";
import { routeError } from "@/lib/route-errors";
import { requireSessionAccess } from "@/lib/session";

/**
 * GET /api/sessions/[id]/heatmap
 * The live picture of the class, polled by the dashboard every 3 s. No AI:
 * buildHeatmapData() (lib/heatmap.ts) is the same builder the AI
 * recommendations read, so both always describe the class the same way.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    if (!Uuid.safeParse(id).success) return fail("Unknown session.", 404);
    const denied = await requireSessionAccess(id);
    if (denied) return denied;

    const heatmap = await buildHeatmapData(id);
    if (!heatmap) return fail("Unknown session.", 404);

    return ok<HeatmapData>(heatmap);
  } catch (error) {
    return routeError(error, "sessions/heatmap");
  }
}
