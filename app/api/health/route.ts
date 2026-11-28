import { fail, ok } from "@/lib/api-response";
import { MissingEnvError } from "@/lib/env";
import { getSupabase } from "@/lib/supabase/server";

// PostgREST / Postgres codes for "table does not exist": the connection and
// the key work, but migrations have not been run yet.
const MISSING_TABLE_CODES = new Set(["PGRST205", "42P01"]);

export async function GET() {
  try {
    const { error } = await getSupabase()
      .from("classes")
      .select("id")
      .limit(1);

    if (error && !MISSING_TABLE_CODES.has(error.code)) {
      console.error("[health] supabase error:", error.code, error.message);
      return fail("No se ha podido conectar con la base de datos.", 503);
    }

    return ok({ db: "ok" as const, schema: error ? ("pending" as const) : ("ok" as const) });
  } catch (error) {
    if (error instanceof MissingEnvError) {
      console.error("[health]", error.message);
      return fail("Falta configuración del servidor.", 500);
    }
    console.error("[health] unexpected error:", error);
    return fail("No se ha podido conectar con la base de datos.", 503);
  }
}
