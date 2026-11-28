/**
 * Painted, textured card background for the topic cards (design/inspo/02):
 * soft blotches of the topic's colour family pushed around by turbulence,
 * a layer of smaller dabs, canvas weave and grain. All SVG filters, no images.
 */

export type Palette = {
  id: string;
  base: [string, string];
  /** big soft blotches: [cx, cy, rx, ry, color, opacity] */
  wash: [number, number, number, number, string, number][];
  /** smaller dabs with sharper edges */
  dabs: [number, number, number, number, string, number][];
  seed: number;
};

function prng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Many small, low-contrast brush dabs in the palette's own colours. */
function scatter(palette: Palette) {
  const r = prng(palette.seed * 97 + 13);
  const colors = [...palette.wash, ...palette.dabs].map((w) => w[4]);
  return Array.from({ length: 64 }, () => {
    const cx = Math.round(r() * 400 - 10);
    const cy = Math.round(r() * 520 - 10);
    const rx = Math.round(8 + r() * 22);
    return {
      cx,
      cy,
      rx,
      ry: Math.round(rx * (0.45 + r() * 0.4)),
      rot: Math.round(r() * 180),
      fill: colors[Math.floor(r() * colors.length)]!,
      o: Math.round((0.12 + r() * 0.2) * 100) / 100,
    };
  });
}

export function PaintedField({ palette }: { palette: Palette }) {
  const { id, base, wash, dabs, seed } = palette;
  const marks = scatter(palette);
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 380 500"
      preserveAspectRatio="xMidYMid slice"
      className="pointer-events-none absolute inset-0 size-full"
    >
      <defs>
        <linearGradient id={`${id}-base`} x1="0" y1="0" x2="0.35" y2="1">
          <stop offset="0" stopColor={base[0]} />
          <stop offset="1" stopColor={base[1]} />
        </linearGradient>
        <filter id={`${id}-wash`} x="-30%" y="-30%" width="160%" height="160%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.011" numOctaves="3" seed={seed} result="warp" />
          <feDisplacementMap in="SourceGraphic" in2="warp" scale="120" xChannelSelector="R" yChannelSelector="G" result="d" />
          <feGaussianBlur in="d" stdDeviation="14" />
        </filter>
        <filter id={`${id}-dabs`} x="-30%" y="-30%" width="160%" height="160%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="3" seed={seed + 2} result="warp" />
          <feDisplacementMap in="SourceGraphic" in2="warp" scale="30" xChannelSelector="R" yChannelSelector="G" result="d" />
          <feGaussianBlur in="d" stdDeviation="3.2" />
        </filter>
        {/* canvas: woven threads + fine grain, as luminance on a transparent layer */}
        <filter id={`${id}-canvas`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9 0.06" numOctaves="2" seed={seed + 4} result="h" />
          <feTurbulence type="fractalNoise" baseFrequency="0.06 0.9" numOctaves="2" seed={seed + 6} result="v" />
          <feBlend in="h" in2="v" mode="multiply" result="weave" />
          <feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="2" seed={seed + 8} result="grain" />
          <feBlend in="weave" in2="grain" mode="screen" result="tex" />
          <feColorMatrix
            in="tex"
            type="matrix"
            values="0.33 0.33 0.33 0 0  0.33 0.33 0.33 0 0  0.33 0.33 0.33 0 0  0 0 0 0 0.55"
          />
        </filter>
        <linearGradient id={`${id}-scrim`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0.5" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.34" />
        </linearGradient>
      </defs>

      <rect width="380" height="500" fill={`url(#${id}-base)`} />
      <g filter={`url(#${id}-wash)`}>
        {wash.map(([cx, cy, rx, ry, fill, o], i) => (
          <ellipse key={i} cx={cx} cy={cy} rx={rx} ry={ry} fill={fill} opacity={o} />
        ))}
      </g>
      <g filter={`url(#${id}-dabs)`}>
        {dabs.map(([cx, cy, rx, ry, fill, o], i) => (
          <ellipse key={i} cx={cx} cy={cy} rx={rx} ry={ry} fill={fill} opacity={o * 0.6} />
        ))}
        {marks.map((m, i) => (
          <ellipse
            key={`m${i}`}
            cx={m.cx}
            cy={m.cy}
            rx={m.rx}
            ry={m.ry}
            transform={`rotate(${m.rot} ${m.cx} ${m.cy})`}
            fill={m.fill}
            opacity={m.o}
          />
        ))}
      </g>
      <rect width="380" height="500" filter={`url(#${id}-canvas)`} style={{ mixBlendMode: "overlay" }} opacity="0.9" />
      <rect width="380" height="500" fill={`url(#${id}-scrim)`} />
    </svg>
  );
}
