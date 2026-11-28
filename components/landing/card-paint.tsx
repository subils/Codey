/**
 * Painterly bottom of a "How it works" pastel card (design/inspo/03): a torn,
 * grainy sheet of a deeper tone rising from the bottom edge, plus soft white
 * clouds on the sky card. Pure SVG filters (feTurbulence + feDisplacementMap),
 * no images. Filter ids are namespaced per variant so the three cards never
 * clash.
 */

type Variant = "lavender" | "sky" | "mint";

const PAINT: Record<Variant, { deep: string; mid: string; seed: number; torn: string; mid2: string }> = {
  lavender: {
    deep: "#9EAAEB",
    mid: "#B3BDF1",
    seed: 7,
    // rises on the left, dips toward the right
    torn: "M-20 96 C 30 70 70 104 118 84 S 196 112 238 124 S 320 140 380 128 V 260 H -20 Z",
    mid2: "M-20 150 C 40 132 96 160 150 146 S 260 168 380 150 V 260 H -20 Z",
  },
  sky: {
    deep: "#7EC1EE",
    mid: "#93CDF1",
    seed: 11,
    torn: "M-20 120 C 40 112 84 74 138 92 S 214 58 262 76 S 330 64 380 54 V 260 H -20 Z",
    mid2: "M-20 170 C 50 160 120 176 190 160 S 300 150 380 130 V 260 H -20 Z",
  },
  mint: {
    deep: "#9CD9AC",
    mid: "#B0E2BB",
    seed: 19,
    torn: "M-20 46 C 10 40 28 70 44 96 S 70 150 96 176 S 140 214 200 222 S 320 228 380 226 V 260 H -20 Z",
    mid2: "M-20 120 C 20 140 40 180 80 200 S 160 236 380 240 V 260 H -20 Z",
  },
};

export function CardPaint({ variant }: { variant: Variant }) {
  const p = PAINT[variant];
  const id = `hiw-${variant}`;
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 360 240"
      preserveAspectRatio="xMidYMax slice"
      className="pointer-events-none absolute inset-x-0 bottom-0 h-[64%] w-full"
    >
      <defs>
        <filter id={`${id}-torn`} x="-10%" y="-20%" width="120%" height="140%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="4" seed={p.seed} result="warp" />
          <feDisplacementMap in="SourceGraphic" in2="warp" scale="22" xChannelSelector="R" yChannelSelector="G" result="torn" />
          <feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="2" seed={p.seed + 3} result="grain" />
          {/* light speckles where the grain is dark: dry-brush paper tooth */}
          <feColorMatrix
            in="grain"
            type="matrix"
            values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  -1.4 0 0 0 0.78"
            result="speckle"
          />
          <feComposite in="speckle" in2="torn" operator="in" result="tooth" />
          <feMerge>
            <feMergeNode in="torn" />
            <feMergeNode in="tooth" />
          </feMerge>
        </filter>
        <filter id={`${id}-cloud`} x="-30%" y="-30%" width="160%" height="160%">
          <feTurbulence type="fractalNoise" baseFrequency="0.022" numOctaves="3" seed={p.seed + 5} result="warp" />
          <feDisplacementMap in="SourceGraphic" in2="warp" scale="34" xChannelSelector="R" yChannelSelector="G" result="d" />
          <feGaussianBlur in="d" stdDeviation="5" />
        </filter>
      </defs>

      <g filter={`url(#${id}-torn)`}>
        <path d={p.torn} fill={p.mid} opacity="0.9" />
        <path d={p.mid2} fill={p.deep} opacity="0.75" />
      </g>

      {variant === "sky" ? (
        <g filter={`url(#${id}-cloud)`} fill="#FFFFFF">
          <ellipse cx="300" cy="150" rx="70" ry="52" opacity="0.95" />
          <ellipse cx="236" cy="196" rx="70" ry="40" opacity="0.9" />
          <ellipse cx="350" cy="92" rx="34" ry="40" opacity="0.85" />
          <ellipse cx="150" cy="232" rx="90" ry="30" opacity="0.75" />
        </g>
      ) : null}
    </svg>
  );
}
