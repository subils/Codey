/*
 * Same name → same character, Kahoot style (DESIGN.md "Personajes de
 * estado"). Pure and client-safe: the student screen, the teacher dashboard
 * and the server (Wrapped with hidden names) all derive the avatar here, so
 * a student keeps the same character everywhere.
 */

export type Shape = "circle" | "flower" | "hexagon" | "squircle" | "stack" | "quarter";
export type Avatar = { shape: Shape; color: string };

const AVATARS: Avatar[] = [
  { shape: "stack", color: "#B48ADB" },
  { shape: "circle", color: "#FFA6D5" },
  { shape: "squircle", color: "#19A7FF" },
  { shape: "quarter", color: "#FFC40D" },
  { shape: "flower", color: "#FF6FB5" },
  { shape: "hexagon", color: "#0B63F3" },
  { shape: "circle", color: "#FF9E0C" },
  { shape: "squircle", color: "#9A62C8" },
];

/** Hash of the name (lowercase, trimmed) over the 8 fixed avatars. */
export function avatarFor(name: string): Avatar {
  let hash = 0;
  for (const ch of name.trim().toLowerCase()) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return AVATARS[hash % AVATARS.length];
}
