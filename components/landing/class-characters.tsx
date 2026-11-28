/**
 * Codey's student characters (design/inspo/01, our own drawing): one flat
 * geometric shape, one flat colour, a black stroked face. Used as the seats
 * of the sample class in "The teacher decides". Pure SVG, no filters.
 *
 * Moods follow DESIGN.md → "Personajes de estado":
 * - calm: closed eyes and a smile (got the line right);
 * - stuck: one open eye and one spiral eye (got the line wrong);
 * - focused: both eyes open, looking up (will practise it next class);
 * - happy: happy closed eyes and a wide smile (the class moves on).
 *
 * `ghost` mutes a character (flat dark body, light face) so the ones in focus
 * stand out on the dark stage without muddy, half-transparent colours.
 */

export type Mood = "calm" | "stuck" | "focused" | "happy";

export type Shape = "circle" | "flower" | "hexagon" | "triangle" | "square" | "stack" | "quarter" | "dome";

/** Character palette from DESIGN.md, minus tomato and green (semantic only). */
export const CHARACTER_COLORS = [
  "#FFA6D5", // pink
  "#19A7FF", // sky
  "#FF9E0C", // amber
  "#9A62C8", // plum
  "#FFC40D", // sun
  "#0B63F3", // blue
  "#FF6FB5", // rose
  "#B48ADB", // lilac
  "#FF7A00", // orange
] as const;

export const SHAPES: Shape[] = ["circle", "hexagon", "flower", "dome", "square", "stack", "quarter", "triangle"];

const INK = "#161616";

/** Body of each shape on a 64×64 grid; `dy` nudges the face to the visual centre. */
function Body({ shape, color }: { shape: Shape; color: string }) {
  // rounded corners on polygons: a same-colour stroke with round joins
  const round = { fill: color, stroke: color, strokeWidth: 7, strokeLinejoin: "round" as const };
  switch (shape) {
    case "circle":
      return <circle cx="32" cy="32" r="28" fill={color} />;
    case "flower":
      return (
        <g fill={color}>
          <circle cx="20.5" cy="20.5" r="15" />
          <circle cx="43.5" cy="20.5" r="15" />
          <circle cx="20.5" cy="43.5" r="15" />
          <circle cx="43.5" cy="43.5" r="15" />
          <circle cx="32" cy="32" r="16" />
        </g>
      );
    case "hexagon":
      return <polygon points="18,7 46,7 59,32 46,57 18,57 5,32" {...round} />;
    case "triangle":
      return <polygon points="32,8 58,55 6,55" {...round} />;
    case "square":
      return <rect x="5" y="5" width="54" height="54" rx="13" fill={color} />;
    case "stack":
      return (
        <g fill={color}>
          <rect x="7" y="4" width="50" height="22" rx="11" />
          <rect x="3" y="20" width="58" height="24" rx="12" />
          <rect x="7" y="38" width="50" height="22" rx="11" />
        </g>
      );
    case "quarter":
      return <path d="M8 58V8a50 50 0 0 1 50 50Z" {...round} />;
    case "dome":
      return <path d="M5 59V32a27 27 0 0 1 54 0v27Z" fill={color} />;
  }
}

const FACE_DY: Record<Shape, number> = {
  circle: 0,
  flower: 0,
  hexagon: 0,
  triangle: 9,
  square: 0,
  stack: 0,
  quarter: 10,
  dome: 4,
};
const FACE_DX: Record<Shape, number> = {
  circle: 0,
  flower: 0,
  hexagon: 0,
  triangle: 0,
  square: 0,
  stack: 0,
  quarter: -5,
  dome: 0,
};

/** Spiral eye (≈2 turns, r 0.5 → 4.6) centred on the right eye at (40.5, 30). */
const SPIRAL = (() => {
  const pts: string[] = [];
  for (let i = 0; i <= 48; i++) {
    const t = i / 48;
    const a = t * Math.PI * 4;
    const r = 0.5 + t * 4.1;
    pts.push(`${(40.5 + r * Math.cos(a)).toFixed(2)} ${(30 + r * Math.sin(a)).toFixed(2)}`);
  }
  return `M${pts.join("L")}`;
})();

function Face({ mood, ink }: { mood: Mood; ink: string }) {
  const line = { fill: "none", stroke: ink, strokeWidth: 2.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  switch (mood) {
    case "calm":
      return (
        <g {...line}>
          <path d="M20.5 28.5q3.5 3.6 7 0M36.5 28.5q3.5 3.6 7 0" />
          <path d="M25 37q7 5.6 14 0" />
        </g>
      );
    case "happy":
      return (
        <g {...line}>
          <path d="M20.5 30q3.5-4.4 7 0M36.5 30q3.5-4.4 7 0" />
          <path d="M23.5 36.5q8.5 9 17 0" />
        </g>
      );
    case "focused":
      return (
        <g>
          <circle cx="24" cy="30" r="6.2" fill="#fff" />
          <circle cx="40" cy="30" r="6.2" fill="#fff" />
          <circle cx="24.6" cy="27.6" r="3" fill={INK} />
          <circle cx="40.6" cy="27.6" r="3" fill={INK} />
          <path d="M29 41h6" {...line} />
        </g>
      );
    case "stuck":
      return (
        <g>
          <circle cx="23.5" cy="30" r="6.4" fill="#fff" />
          <circle cx="40.5" cy="30" r="6.4" fill="#fff" />
          <circle cx="22.4" cy="30.4" r="3" fill={INK} />
          {/* spiral eye: confusion (the orange spiral of design/inspo/01) */}
          <path d={SPIRAL} fill="none" stroke="#FF7A00" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M28.5 41.5q3.5-2 7 0" {...line} />
        </g>
      );
  }
}

/** Muted body and face for "ghost" seats on the dark stage (students not in focus). */
const GHOST = { body: "#34313A", face: "#8E8995" };

export function Character({
  shape,
  color,
  mood,
  ghost = false,
  className,
}: {
  shape: Shape;
  color: string;
  mood: Mood;
  /** Recede into the background: flat muted body, light face. */
  ghost?: boolean;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={className}>
      <Body shape={shape} color={ghost ? GHOST.body : color} />
      <g transform={`translate(${FACE_DX[shape]} ${FACE_DY[shape]})`}>
        <Face mood={mood} ink={ghost ? GHOST.face : INK} />
      </g>
    </svg>
  );
}
