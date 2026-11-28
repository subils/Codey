/**
 * Runs a SQL file against the Supabase database with psql:
 *   npm run db:seed              → supabase/seed.sql (resets DEMO01 and SMOKE1)
 *   npm run db:sql -- <file.sql> → any file, e.g. a migration
 *
 * Needs `psql` installed and SUPABASE_DB_URL in .env.local (session pooler
 * connection string; the password is secret: never commit it or paste it in
 * a chat with an agent). The script never prints the URL.
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const file = process.argv[2];
if (!file) {
  console.error("Usage: npm run db:sql -- <file.sql>");
  process.exit(1);
}

let url = process.env.SUPABASE_DB_URL;
if (!url && fs.existsSync(".env.local")) {
  for (const line of fs.readFileSync(".env.local", "utf8").split("\n")) {
    if (line.startsWith("SUPABASE_DB_URL=")) url = line.slice("SUPABASE_DB_URL=".length).trim();
  }
}
if (!url) {
  console.error("Missing SUPABASE_DB_URL (add it to .env.local).");
  process.exit(1);
}

const target = path.resolve(file);
if (!fs.existsSync(target)) {
  console.error(`File not found: ${file}`);
  process.exit(1);
}

console.log(`Running ${path.relative(process.cwd(), target)} …`);
const result = spawnSync("psql", [url, "-v", "ON_ERROR_STOP=1", "-q", "-f", target], { stdio: "inherit" });
if (result.error) {
  console.error("Could not run psql. Is it installed? (brew install libpq)");
  process.exit(1);
}
process.exit(result.status ?? 1);
