/**
 * Hand-drawn cluster of organic shapes for the footer, in the style and the
 * literal colours of design/inspo/05 (sampled from the image, see DESIGN.md
 * "Landing sections"). Our own drawing, not a trace: speech bubbles, hearts,
 * zigzags, leaves, a star and a flower, each with crayon stripes, dots or
 * squiggles, a paper-white halo and a sketchy pencil outline.
 *
 * Everything is generated deterministically at render time (Server Component),
 * so the SVG is static markup. ViewBox 1200×632 from y = -112: the top row of
 * shapes is whole, with a band of bare paper above it, so the panel opens on
 * paper instead of shapes sliced by its top edge.
 */

/* Colours sampled from design/inspo/05 (k-means per shape). */
export const FOOTER_COLORS = {
  orange: "#F84E03",
  mustard: "#EEB20B",
  black: "#010000",
  lilac: "#E1ABE4",
  green: "#01472A",
  mint: "#B0D2D2",
  // stripe colours
  onOrange: "#F7A813",
  onMustard: "#180B00",
  onMustardAlt: "#EE7C04",
  onBlack: "#E3AB1E",
  onBlackAlt: "#D8A6D9",
  onLilac: "#174538",
  onLilacAlt: "#B3CED5",
  onLilacOrange: "#E56149",
  onGreen: "#C6A0CE",
  onGreenSpots: "#ABD2CD",
  onMint: "#104B36",
  onMintOrange: "#E45615",
  onStar: "#E6DFD8",
  halo: "#F6F6F4",
  pencil: "#141414",
} as const;

const C = FOOTER_COLORS;

/* ---------------------------------------------------------------- */
/* deterministic generators                                          */
/* ---------------------------------------------------------------- */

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

const f = (n: number) => Math.round(n * 10) / 10;

type Box = [x: number, y: number, w: number, h: number];

type Fill =
  | { kind: "lines" | "wave" | "zig"; color: string; angle: number; gap: number; width: number; amp?: number }
  | { kind: "cross"; color: string; angles: [number, number]; gap: number; width: number }
  | { kind: "spots"; color: string; size: number; gap: number }
  | { kind: "dashes"; color: string; gap: number; width: number }
  | { kind: "path"; color: string; d: string; width: number };

function linePaths(box: Box, angle: number, gap: number, kind: "lines" | "wave" | "zig", amp: number, seed: number) {
  const [x, y, w, h] = box;
  const r = prng(seed);
  const cx = x + w / 2;
  const cy = y + h / 2;
  const R = Math.hypot(w, h) / 2 + 12;
  const a = (angle * Math.PI) / 180;
  const dx = Math.cos(a);
  const dy = Math.sin(a);
  const nx = -dy;
  const ny = dx;
  const out: string[] = [];
  for (let o = -R + r() * gap; o <= R; o += gap * (0.82 + r() * 0.36)) {
    const step = kind === "zig" ? 16 : 22;
    const phase = r() * Math.PI * 2;
    const pts: string[] = [];
    let k = 0;
    for (let t = -R; t <= R + step; t += step, k++) {
      let off = (r() - 0.5) * 2.4;
      if (kind === "wave") off += Math.sin(t / 26 + phase) * amp;
      if (kind === "zig") off += (k % 2 ? 1 : -1) * amp;
      const px = cx + dx * t + nx * (o + off);
      const py = cy + dy * t + ny * (o + off);
      pts.push(`${f(px)} ${f(py)}`);
    }
    out.push(`M${pts.join("L")}`);
  }
  return out;
}

function FillMarks({ fill, box, seed }: { fill: Fill; box: Box; seed: number }) {
  if (fill.kind === "path") {
    return <path d={fill.d} fill="none" stroke={fill.color} strokeWidth={fill.width} strokeLinecap="round" strokeLinejoin="round" />;
  }
  if (fill.kind === "spots" || fill.kind === "dashes") {
    const [x, y, w, h] = box;
    const r = prng(seed);
    const marks = [];
    for (let py = y + fill.gap / 2; py < y + h; py += fill.gap) {
      for (let px = x + fill.gap / 2; px < x + w; px += fill.gap) {
        const jx = px + (r() - 0.5) * fill.gap * 0.6;
        const jy = py + (r() - 0.5) * fill.gap * 0.6;
        const rot = r() * 180;
        if (fill.kind === "spots") {
          const s = fill.size * (0.75 + r() * 0.5);
          marks.push(
            <ellipse key={`${px}-${py}`} cx={f(jx)} cy={f(jy)} rx={f(s * 0.62)} ry={f(s)} transform={`rotate(${f(rot)} ${f(jx)} ${f(jy)})`} fill={fill.color} />,
          );
        } else {
          const len = fill.gap * (0.32 + r() * 0.2);
          const a = (rot * Math.PI) / 180;
          marks.push(
            <path
              key={`${px}-${py}`}
              d={`M${f(jx - Math.cos(a) * len)} ${f(jy - Math.sin(a) * len)}L${f(jx + Math.cos(a) * len)} ${f(jy + Math.sin(a) * len)}`}
              stroke={fill.color}
              strokeWidth={fill.width}
              strokeLinecap="round"
            />,
          );
        }
      }
    }
    return <>{marks}</>;
  }
  const sets: [number, number][] =
    fill.kind === "cross" ? [[fill.angles[0], seed], [fill.angles[1], seed + 7]] : [[fill.angle, seed]];
  const kind = fill.kind === "cross" ? "wave" : fill.kind;
  const amp = fill.kind === "cross" ? 4 : (fill.amp ?? 3);
  return (
    <g fill="none" stroke={fill.color} strokeWidth={fill.width} strokeLinecap="round" strokeLinejoin="round">
      {sets.flatMap(([angle, s]) =>
        linePaths(box, angle, fill.gap, kind, amp, s).map((d, i) => <path key={`${angle}-${i}`} d={d} />),
      )}
    </g>
  );
}

/* ---------------------------------------------------------------- */
/* the shapes                                                         */
/* ---------------------------------------------------------------- */

/** `t` is an optional SVG transform used to place and size a drawn shape. */
type Shape = { d: string; color: string; box: Box; fills: Fill[]; halo?: number; t?: string };

const SHAPES: Shape[] = [
  // top-left corner blob, mint with an orange looping line (cut by the left edge only)
  {
    d: "M-10 -20C-4 -50 90 -52 96 -20C100 14 88 46 70 66C52 86 28 100 6 104C-4 106-10 100-10 92Z",
    color: C.mint,
    box: [-10, -54, 110, 164],
    fills: [{ kind: "path", color: C.onMintOrange, width: 6, d: "M58 -12C26 18 4 40 24 52C44 64 52 30 30 34C8 38 2 70 -6 88" }],
  },
  // orange blob, rounded top, mustard stripes
  {
    d: "M140 -20C146 -50 326 -52 332 -20C338 14 326 38 306 50C288 60 266 56 254 48C242 62 220 72 198 70C172 66 152 50 146 28C142 14 140 0 140 -20Z",
    color: C.orange,
    box: [136, -54, 200, 128],
    fills: [{ kind: "wave", color: C.onOrange, angle: -24, gap: 24, width: 8, amp: 2 }],
  },
  // small pink bubble, orange stripes
  {
    d: "M356 8C364 14 370 22 372 28C384 34 388 50 380 62C370 76 344 78 334 64C324 50 330 32 346 26C348 18 350 12 356 8Z",
    color: C.lilac,
    box: [326, 4, 64, 76],
    fills: [{ kind: "lines", color: C.onLilacOrange, angle: -8, gap: 9, width: 4 }],
    halo: 10,
  },
  // small mint leaf, green stripes
  {
    d: "M424 22C442 34 450 60 440 86C434 100 428 108 422 116C414 104 404 92 402 72C400 48 408 32 424 22Z",
    color: C.mint,
    box: [398, 18, 54, 100],
    fills: [{ kind: "lines", color: C.onMint, angle: 58, gap: 12, width: 3.5 }],
    halo: 10,
  },
  // big mustard bubble, rounded top, orange stripes
  {
    d: "M462 -20C468 -54 698 -56 704 -20C706 30 700 70 692 96C690 104 684 108 674 106L604 98C594 110 588 124 580 134C576 120 570 106 560 98L490 92C476 90 470 80 468 66C464 40 462 10 462 -20Z",
    color: C.mustard,
    box: [460, -58, 248, 194],
    fills: [{ kind: "lines", color: C.onMustardAlt, angle: -32, gap: 26, width: 7 }],
  },
  // mint drop, rounded top, green stripes
  {
    d: "M722 -20C726 -44 796 -46 800 -20C804 6 798 30 784 44C772 56 756 58 744 50C730 40 722 18 722 -20Z",
    color: C.mint,
    box: [720, -48, 84, 108],
    fills: [{ kind: "wave", color: C.onMint, angle: 30, gap: 14, width: 3.5, amp: 3 }],
    halo: 10,
  },
  // dark green speech bubble with a lilac loop
  {
    d: "M70 92C120 76 200 66 252 70C276 72 290 86 288 110C286 150 280 186 268 214C262 228 250 234 232 232L104 222C90 236 70 246 44 252C56 238 64 222 64 206C50 196 40 178 36 156C32 126 44 100 70 92Z",
    color: C.green,
    box: [32, 66, 260, 188],
    t: "translate(32 92) scale(0.8) translate(-32 -66)",
    fills: [
      {
        kind: "path",
        color: C.onGreen,
        width: 11,
        d: "M86 204C66 152 116 110 168 120C220 130 204 192 160 182C118 172 146 108 200 100C252 92 272 142 242 172C212 202 162 202 128 188",
      },
    ],
  },
  // mustard ribbon, black zigzag
  {
    d: "M246 94C282 100 318 106 348 120C344 134 342 148 344 162C310 152 276 144 242 140C248 126 250 110 246 94Z",
    color: C.mustard,
    box: [240, 92, 110, 72],
    fills: [{ kind: "zig", color: C.onMustard, angle: 8, gap: 15, width: 4.5, amp: 6 }],
    halo: 10,
  },
  // small orange bubble, mustard spots
  {
    d: "M292 182C308 182 318 194 318 208C318 222 306 232 294 232L286 242L284 230C272 226 266 216 266 206C266 192 278 182 292 182Z",
    color: C.orange,
    box: [264, 180, 56, 64],
    fills: [{ kind: "spots", color: C.onOrange, size: 7, gap: 20 }],
    halo: 10,
  },
  // tiny mustard lemon, black stripes
  {
    d: "M204 246C210 226 232 216 252 222C262 226 262 236 256 244C246 254 222 256 204 246Z",
    color: C.mustard,
    box: [202, 216, 62, 42],
    fills: [{ kind: "lines", color: C.onMustard, angle: 68, gap: 10, width: 4 }],
    halo: 9,
    t: "translate(-92 46)",
  },
  // big black zigzag, mustard waves
  {
    d: "M370 110L404 82L422 160L470 94L488 182L538 106L568 126L540 248L522 352L488 298L470 372L436 294L404 358L388 262L350 292Z",
    color: C.black,
    box: [348, 80, 222, 294],
    t: "translate(348 80) scale(0.86) translate(-348 -80)",
    fills: [{ kind: "wave", color: C.onBlack, angle: 64, gap: 34, width: 7, amp: 7 }],
  },
  // small orange bubble, mustard stripes
  {
    d: "M518 132C534 132 546 144 544 160C542 174 530 184 516 182L508 192L506 180C496 174 490 164 492 152C494 140 504 132 518 132Z",
    color: C.orange,
    box: [488, 130, 60, 64],
    fills: [{ kind: "lines", color: C.onOrange, angle: 42, gap: 10, width: 4 }],
    halo: 9,
  },
  // lilac heart, dark green zigzag stripes
  {
    d: "M196 262C228 244 262 268 270 300C286 282 318 280 336 304C356 330 352 370 330 400C318 418 300 432 286 446C250 430 216 410 192 380C168 350 158 296 196 262Z",
    color: C.lilac,
    box: [164, 248, 194, 200],
    fills: [{ kind: "zig", color: C.onLilac, angle: -38, gap: 26, width: 7, amp: 5 }],
  },
  // big mustard pennant bubble, black stripes
  {
    d: "M600 236C608 300 608 380 598 456C596 474 588 484 574 486L516 492C506 500 498 508 486 512C488 502 486 494 478 488C452 480 436 460 432 434C428 410 438 388 456 370L590 238C594 234 598 234 600 236Z",
    color: C.mustard,
    box: [430, 232, 180, 282],
    fills: [{ kind: "lines", color: C.onMustard, angle: 82, gap: 26, width: 6 }],
  },
  // small orange triangle, black dots
  {
    d: "M720 86C736 92 752 94 768 88C762 114 752 140 744 162C738 138 728 112 720 86Z",
    color: C.orange,
    box: [718, 84, 52, 80],
    fills: [{ kind: "spots", color: C.black, size: 2.6, gap: 11 }],
    halo: 9,
  },
  // dark green leaf, mint spots
  {
    d: "M596 196C586 168 592 136 612 128C630 122 644 138 650 156C648 126 660 104 680 102C702 100 712 124 708 152C720 132 740 128 752 140C766 156 756 196 734 220C712 244 680 256 650 252C624 248 604 226 596 196Z",
    color: C.green,
    box: [586, 100, 176, 156],
    fills: [{ kind: "spots", color: C.onGreenSpots, size: 9, gap: 30 }],
  },
  // tiny black bubble, mustard stripes
  {
    d: "M640 300C636 284 650 272 668 272C688 272 700 284 698 298C696 312 680 318 664 316L650 324L652 312C646 310 642 306 640 300Z",
    color: C.black,
    box: [636, 270, 66, 56],
    fills: [{ kind: "lines", color: C.onBlack, angle: 70, gap: 12, width: 6 }],
    halo: 9,
    t: "translate(-6 -4)",
  },
  // tiny mint bubble, orange stripes
  {
    d: "M612 336C628 330 646 336 648 350C650 362 638 368 626 366L616 374L618 362C608 358 604 344 612 336Z",
    color: C.mint,
    box: [604, 328, 46, 48],
    fills: [{ kind: "lines", color: C.onMintOrange, angle: 20, gap: 9, width: 3.5 }],
    halo: 9,
    t: "translate(112 -50)",
  },
  // small pink bubble, orange stripes
  {
    d: "M790 84C796 70 822 64 838 72C850 80 846 98 830 102C818 106 804 104 794 100L782 108L788 96C786 92 788 88 790 84Z",
    color: C.lilac,
    box: [780, 64, 70, 46],
    fills: [{ kind: "lines", color: C.onLilacOrange, angle: 70, gap: 9, width: 4 }],
    halo: 9,
  },
  // mint square bubble, crossing green lines
  {
    d: "M790 130L866 126C872 114 878 106 886 102C884 112 884 120 888 126L912 126C920 126 924 132 922 142L914 226C914 234 906 240 896 238L800 236C790 236 784 228 784 218L782 142C782 134 784 130 790 130Z",
    color: C.mint,
    box: [780, 100, 146, 142],
    fills: [{ kind: "cross", color: C.onMint, angles: [-14, 36], gap: 32, width: 4 }],
  },
  // black zigzag crown, rounded top, lilac bands
  {
    d: "M864 -20C872 -52 1142 -54 1150 -20L1140 30C1130 60 1120 90 1112 120L1082 70L1060 140L1030 60L1000 132L972 52L944 120L920 50L900 112Z",
    color: C.black,
    box: [860, -56, 292, 198],
    fills: [{ kind: "lines", color: C.onBlackAlt, angle: 68, gap: 32, width: 12 }],
  },
  // big orange heart, mustard waves
  {
    d: "M640 330C668 304 706 312 718 346C728 318 770 306 796 330C822 354 818 400 790 430C760 462 712 478 660 490C640 494 616 490 612 480C630 470 646 454 652 436C628 414 616 380 624 354C628 344 632 336 640 330Z",
    color: C.orange,
    box: [610, 306, 214, 190],
    t: "translate(612 488) scale(0.82) translate(-612 -488)",
    fills: [{ kind: "wave", color: C.onOrange, angle: 8, gap: 27, width: 9, amp: 3 }],
  },
  // lilac speech bubble, mint stripes
  {
    d: "M768 262C810 254 860 252 912 258C922 260 926 268 922 280L892 378C886 392 876 398 866 396L862 420C860 440 858 456 856 468C846 446 836 424 826 404C800 396 784 380 776 356C768 330 764 300 768 262Z",
    color: C.lilac,
    box: [764, 252, 162, 218],
    t: "translate(876 468) scale(0.88) translate(-856 -468)",
    fills: [{ kind: "lines", color: C.onLilacAlt, angle: 70, gap: 23, width: 9 }],
  },
  // mustard flower, black stripes
  {
    d: "M980 118C1000 108 1018 120 1020 138C1040 132 1060 146 1058 168C1078 176 1082 204 1064 220C1076 240 1070 266 1048 272C1046 296 1024 310 1004 300C994 322 972 344 952 340C964 318 966 296 958 278C936 270 930 244 944 228C928 210 934 182 956 176C952 152 962 128 980 118Z",
    color: C.mustard,
    box: [928, 108, 152, 236],
    fills: [{ kind: "wave", color: C.onMustard, angle: 76, gap: 21, width: 5.5, amp: 3 }],
  },
  // orange star cut by the right edge, pale dashes
  {
    d: "M1090 92L1124 120L1168 100L1176 140L1214 160L1190 196L1200 240L1156 236L1128 266L1104 226L1060 222L1076 184L1048 150L1092 140Z",
    color: C.orange,
    box: [1046, 90, 170, 178],
    fills: [{ kind: "dashes", color: C.onStar, gap: 22, width: 4 }],
  },
  // tiny black bubble, lilac stripes
  {
    d: "M944 368C952 352 980 348 994 360C1004 370 1000 388 984 394C972 398 960 398 950 394L938 404L942 390C938 384 940 374 944 368Z",
    color: C.black,
    box: [936, 348, 66, 58],
    fills: [{ kind: "lines", color: C.onBlackAlt, angle: 14, gap: 12, width: 5 }],
    halo: 9,
  },
];

/* doodles: little cursive w's, dot clusters and curls, in pencil */
function wiggle(x: number, y: number, n: number, s = 1, rot = 0) {
  let d = `M${x} ${y}`;
  for (let i = 0; i < n; i++) d += `q${2 * s} ${8 * s} ${4 * s} 0q${2 * s} ${8 * s} ${4 * s} 0`;
  return <path key={`w${x}-${y}`} d={d} transform={`rotate(${rot} ${x} ${y})`} />;
}
function dots(x: number, y: number, rot = 0) {
  return (
    <g key={`d${x}-${y}`} transform={`rotate(${rot} ${x} ${y})`} stroke="none" fill={C.pencil}>
      <circle cx={x} cy={y} r="2.3" />
      <circle cx={x + 8} cy={y + 1} r="2.1" />
      <circle cx={x + 16} cy={y + 3} r="2.3" />
    </g>
  );
}
function curl(x: number, y: number, s = 1) {
  return <path key={`c${x}-${y}`} d={`M${x} ${y}c${6 * s} ${-7 * s} ${13 * s} ${-1 * s} ${7 * s} ${5 * s}c${-6 * s} ${6 * s} ${1 * s} ${12 * s} ${8 * s} ${5 * s}`} />;
}

const DOODLES = [
  wiggle(418, 6, 3, 1, -8),
  wiggle(322, 168, 2, 1, 12),
  wiggle(574, 196, 3, 1, -20),
  wiggle(706, 262, 2, 1.1, 10),
  wiggle(860, 92, 2, 1, -14),
  wiggle(950, 420, 3, 1, -6),
  wiggle(1010, 92, 2, 1, 6),
  wiggle(1050, 290, 3, 1, -18),
  wiggle(744, 486, 2, 1, 4),
  wiggle(46, 292, 2, 1, 18),
  wiggle(560, 430, 2, 1, 62),
  dots(222, 80, 10),
  dots(326, 96, -10),
  dots(556, 222, 30),
  dots(398, 402, 12),
  dots(752, 230, -6),
  dots(902, 446, 20),
  dots(1160, 30, 70),
  dots(118, 268, -4),
  curl(604, 266, 1),
  curl(352, 78, 0.9),
  curl(930, 82, 1),
  curl(372, 452, 0.8),
];

export function FooterCluster({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 -112 1200 632" preserveAspectRatio="xMidYMax slice" className={className}>
      <defs>
        {/* wobbly hand-cut edges shared by fills and stripes */}
        <filter id="fc-fill" x="-5%" y="-5%" width="110%" height="110%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed="2" result="warp" />
          <feDisplacementMap in="SourceGraphic" in2="warp" scale="5" xChannelSelector="R" yChannelSelector="G" result="d" />
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="5" result="grain" />
          <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -1.7 0 0 0 2.3" result="tooth" />
          <feComposite in="d" in2="tooth" operator="in" />
        </filter>
        {/* crayon: same wobble, more paper tooth showing through */}
        <filter id="fc-crayon" x="-5%" y="-5%" width="110%" height="110%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed="2" result="warp" />
          <feDisplacementMap in="SourceGraphic" in2="warp" scale="5" xChannelSelector="R" yChannelSelector="G" result="d" />
          <feTurbulence type="fractalNoise" baseFrequency="0.7 0.45" numOctaves="2" seed="11" result="grain" />
          <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -2.7 0 0 0 2.65" result="tooth" />
          <feComposite in="d" in2="tooth" operator="in" />
        </filter>
        {/* pencil: grainy, slightly shaky line */}
        <filter id="fc-pencil" x="-5%" y="-5%" width="110%" height="110%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="8" result="warp" />
          <feDisplacementMap in="SourceGraphic" in2="warp" scale="5" xChannelSelector="R" yChannelSelector="G" result="d" />
          <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="1" seed="3" result="grain" />
          <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -2.6 0 0 0 2.45" result="tooth" />
          <feComposite in="d" in2="tooth" operator="in" />
        </filter>
        <filter id="fc-halo" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed="14" result="warp" />
          <feDisplacementMap in="SourceGraphic" in2="warp" scale="7" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        {SHAPES.map((s, i) => (
          <clipPath key={i} id={`fc-clip-${i}`}>
            <path d={s.d} />
          </clipPath>
        ))}
      </defs>

      {/* pencil outline, then paper halo on top of it: leaves a thin sketchy ring */}
      <g filter="url(#fc-pencil)" fill="none" stroke={C.pencil} strokeLinejoin="round">
        {SHAPES.map((s, i) => (
          <path key={i} d={s.d} transform={s.t} strokeWidth={(s.halo ?? 15) + 2.6} />
        ))}
      </g>
      <g filter="url(#fc-halo)" fill={C.halo} stroke={C.halo} strokeLinejoin="round">
        {SHAPES.map((s, i) => (
          <path key={i} d={s.d} transform={s.t} strokeWidth={s.halo ?? 15} />
        ))}
      </g>

      <g filter="url(#fc-fill)">
        {SHAPES.map((s, i) => (
          <path key={i} d={s.d} transform={s.t} fill={s.color} />
        ))}
      </g>
      <g filter="url(#fc-crayon)">
        {SHAPES.map((s, i) => (
          <g key={i} transform={s.t} clipPath={`url(#fc-clip-${i})`}>
            {s.fills.map((fill, j) => (
              <FillMarks key={j} fill={fill} box={s.box} seed={i * 31 + j * 7 + 1} />
            ))}
          </g>
        ))}
      </g>

      <g filter="url(#fc-pencil)" fill="none" stroke={C.pencil} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        {DOODLES}
      </g>
    </svg>
  );
}
