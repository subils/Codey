/**
 * Validates the problem bank: `npm run bank:check`.
 * Reads supabase/bank/<topic>.json (files starting with "_" are ignored).
 */
import fs from "node:fs";
import path from "node:path";

import { BankFile, TARGET_PER_TOPIC, TOPIC_IDS } from "../lib/bank/schema";

const BANK_DIR = path.join(process.cwd(), "supabase", "bank");
const errors: string[] = [];
const warnings: string[] = [];

const files = fs
  .readdirSync(BANK_DIR)
  .filter((f) => f.endsWith(".json") && !f.startsWith("_"))
  .sort();

const seenProblemIds = new Map<string, string>();
const seenCodes = new Map<string, string>();
const topicsFound = new Set<string>();

for (const file of files) {
  let raw: unknown;
  try {
    raw = JSON.parse(fs.readFileSync(path.join(BANK_DIR, file), "utf8"));
  } catch (e) {
    errors.push(`${file}: JSON inválido (${(e as Error).message})`);
    continue;
  }

  const parsed = BankFile.safeParse(raw);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      errors.push(`${file} → ${issue.path.join(".") || "(raíz)"}: ${issue.message}`);
    }
    continue;
  }

  const bank = parsed.data;
  topicsFound.add(bank.topic);
  if (file !== `${bank.topic}.json`) {
    errors.push(`${file}: el fichero debe llamarse ${bank.topic}.json`);
  }

  const topicCodes = new Set<string>();
  for (const m of bank.misconceptions) {
    if (seenCodes.has(m.code)) errors.push(`${file}: malentendido "${m.code}" repetido (ya está en ${seenCodes.get(m.code)})`);
    seenCodes.set(m.code, file);
    topicCodes.add(m.code);
  }

  for (const p of bank.problems) {
    if (!p.id.startsWith(`${bank.topic}-`)) errors.push(`${file}: la id "${p.id}" debe empezar por "${bank.topic}-"`);
    if (seenProblemIds.has(p.id)) errors.push(`${file}: problema "${p.id}" repetido (ya está en ${seenProblemIds.get(p.id)})`);
    seenProblemIds.set(p.id, file);
    for (const code of p.targetMisconceptions) {
      if (!topicCodes.has(code)) errors.push(`${file} → ${p.id}: "${code}" no está en el catálogo de este tema`);
    }
  }

  const blocks = bank.problems.filter((p) => p.type === "blocks").length;
  const explain = bank.problems.filter((p) => p.type === "explain").length;
  if (blocks !== TARGET_PER_TOPIC.blocks) warnings.push(`${file}: ${blocks} problemas de bloques (objetivo ${TARGET_PER_TOPIC.blocks})`);
  if (explain !== TARGET_PER_TOPIC.explain) warnings.push(`${file}: ${explain} problemas de explicar (objetivo ${TARGET_PER_TOPIC.explain})`);
  if (bank.misconceptions.length < TARGET_PER_TOPIC.misconceptions) {
    warnings.push(`${file}: ${bank.misconceptions.length} malentendidos (objetivo ~${TARGET_PER_TOPIC.misconceptions})`);
  }
  console.log(`✓ ${file}: ${blocks} bloques, ${explain} explicar, ${bank.misconceptions.length} malentendidos`);
}

for (const topic of TOPIC_IDS) {
  if (!topicsFound.has(topic)) warnings.push(`Falta supabase/bank/${topic}.json`);
}

for (const w of warnings) console.log(`⚠ ${w}`);
for (const e of errors) console.error(`✗ ${e}`);
console.log(errors.length ? `\n${errors.length} error(es).` : "\nBanco válido.");
process.exit(errors.length ? 1 : 0);
