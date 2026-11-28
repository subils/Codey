import "server-only";

type ServerEnvName =
  | "SUPABASE_URL"
  | "SUPABASE_SERVICE_ROLE_KEY"
  | "OPENAI_API_KEY"
  | "OPENAI_MODEL"
  | "TEACHER_PIN"
  | "SESSION_SECRET";

export class MissingEnvError extends Error {
  constructor(public readonly variable: ServerEnvName) {
    super(`Missing required environment variable: ${variable}`);
    this.name = "MissingEnvError";
  }
}

/**
 * Reads a required server-side environment variable.
 * Read lazily (inside handlers), never at module load, so `next build`
 * works without secrets.
 */
export function requireEnv(name: ServerEnvName): string {
  const value = process.env[name];
  if (!value || value.trim() === "") {
    throw new MissingEnvError(name);
  }
  return value;
}
