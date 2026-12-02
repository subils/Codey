import { createHmac, timingSafeEqual } from "node:crypto";

/*
 * Per-class teacher keys and the teacher cookie's access list (pure: no env,
 * no cookies, no database, so `npm test` covers it).
 *
 * No database change: a class's teacher key is DERIVED from its id with
 * HMAC-SHA256 and SESSION_SECRET, so it never has to be stored. Same class,
 * same key, always. Rotating SESSION_SECRET invalidates every key (and every
 * cookie): never rotate it while classes are in use.
 *
 * Whoever creates a class gets its key once (and sees it again in the
 * dashboard while logged in). With the class code + key, a teacher gets back
 * into that class from any device. The global TEACHER_PIN is the admin
 * access: every class, and any key can be looked up from the dashboard.
 */

/** Same alphabet as join codes: no 0/O or 1/I, it is copied by hand. */
const KEY_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
/** 8 characters of a 32-letter alphabet: 2^40 keys, shown as XXXX-XXXX. */
const KEY_LENGTH = 8;

/** The teacher key of a class, formatted `XXXX-XXXX`. */
export function teacherKeyFor(secret: string, classId: string): string {
  const digest = createHmac("sha256", secret).update(`class-key:${classId}`).digest();
  let key = "";
  for (let i = 0; i < KEY_LENGTH; i++) key += KEY_ALPHABET[digest[i] % KEY_ALPHABET.length];
  return `${key.slice(0, 4)}-${key.slice(4)}`;
}

/** Uppercase, without spaces or dashes: `7qk2 m9xd` → `7QK2M9XD`. */
export function normalizeKey(key: string): string {
  return key.toUpperCase().replace(/[\s-]/g, "");
}

/** Constant-time check of a typed key against the class's real key. */
export function isValidTeacherKey(secret: string, classId: string, typed: string): boolean {
  const expected = Buffer.from(normalizeKey(teacherKeyFor(secret, classId)));
  const given = Buffer.from(normalizeKey(typed));
  return expected.length === given.length && timingSafeEqual(expected, given);
}

// ------------------------------------------------------------- cookie value

/**
 * What a teacher cookie lets through: every class (admin, global PIN) or only
 * the classes created or unlocked with their key on this browser.
 */
export type TeacherAccess = { kind: "admin" } | { kind: "classes"; classIds: string[] };

/** Value of an admin cookie. Same as before per-class keys, so old cookies keep working. */
export const ADMIN_VALUE = "teacher";
const CLASSES_PREFIX = "c:";
/** Keeps the cookie small (~37 bytes per class); the oldest class drops first. */
export const MAX_CLASSES_PER_COOKIE = 20;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Cookie value (no dots: the signed token uses them as separators). */
export function encodeAccess(access: TeacherAccess): string {
  if (access.kind === "admin") return ADMIN_VALUE;
  return CLASSES_PREFIX + access.classIds.join(",");
}

/** Access from a verified cookie value, or null if it is not one. */
export function decodeAccess(value: string | null): TeacherAccess | null {
  if (!value) return null;
  if (value === ADMIN_VALUE) return { kind: "admin" };
  if (!value.startsWith(CLASSES_PREFIX)) return null;
  const classIds = value.slice(CLASSES_PREFIX.length).split(",").filter((id) => UUID.test(id));
  return classIds.length > 0 ? { kind: "classes", classIds } : null;
}

/** Adds a class to the access (admin already sees every class). Newest last. */
export function withClass(access: TeacherAccess | null, classId: string): TeacherAccess {
  if (access?.kind === "admin") return access;
  const previous = (access?.classIds ?? []).filter((id) => id !== classId);
  return { kind: "classes", classIds: [...previous, classId].slice(-MAX_CLASSES_PER_COOKIE) };
}

export function canAccessClass(access: TeacherAccess, classId: string): boolean {
  return access.kind === "admin" || access.classIds.includes(classId);
}
