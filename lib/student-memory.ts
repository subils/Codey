import "server-only";

import { getSupabase } from "@/lib/supabase/server";

type MemoryRow = { misconception_code: string; confidence: number; evidence_count: number; resolved: boolean };

/**
 * Memory update rules (student_misconceptions). Same rules as
 * app/api/evaluations/route.ts, so blocks and explain problems feed the
 * memory the same way.
 */
const MEMORY = {
  /** New evidence pushes confidence up, never above 1. */
  raise: (old: number, observed: number) => Math.min(1, Math.max(old, observed) * 0.85 + 0.15),
  /** Solving a problem that targets the misconception lowers it. */
  lower: (old: number) => Math.max(0, old - 0.25),
  /** Below this, the misconception counts as resolved. */
  resolvedBelow: 0.3,
};

/**
 * Student memory (student_misconceptions):
 * - a diagnosed misconception gains evidence and confidence, unresolved;
 * - solving a problem lowers the misconceptions it targets; below 0.3 they
 *   count as resolved (docs/PLAN.md, phase 3).
 */
export async function updateStudentMemory(
  studentId: string,
  result: { solved: boolean; misconception: { code: string; confidence: number } | null },
  targets: readonly string[],
  now: string,
): Promise<void> {
  const db = getSupabase();
  const codes = new Set<string>();
  if (result.misconception) codes.add(result.misconception.code);
  if (result.solved) targets.forEach((code) => codes.add(code));
  if (codes.size === 0) return;

  const { data: rows, error } = await db
    .from("student_misconceptions")
    .select("misconception_code, confidence, evidence_count, resolved")
    .eq("student_id", studentId)
    .in("misconception_code", [...codes])
    .returns<MemoryRow[]>();
  if (error) throw error;
  const existing = new Map(rows.map((r) => [r.misconception_code, r]));

  const upserts: Record<string, unknown>[] = [];
  if (result.misconception) {
    const { code, confidence } = result.misconception;
    const old = existing.get(code);
    upserts.push({
      student_id: studentId,
      misconception_code: code,
      confidence: MEMORY.raise(old?.confidence ?? 0, confidence),
      evidence_count: (old?.evidence_count ?? 0) + 1,
      resolved: false,
      updated_at: now,
    });
  }
  if (result.solved) {
    for (const code of targets) {
      const old = existing.get(code);
      if (!old || old.resolved) continue; // nothing to lower
      const confidence = MEMORY.lower(old.confidence);
      upserts.push({
        student_id: studentId,
        misconception_code: code,
        confidence,
        evidence_count: old.evidence_count,
        resolved: confidence < MEMORY.resolvedBelow,
        updated_at: now,
      });
    }
  }
  if (upserts.length === 0) return;
  const { error: upsertError } = await db
    .from("student_misconceptions")
    .upsert(upserts, { onConflict: "student_id,misconception_code" });
  if (upsertError) throw upsertError;
}
