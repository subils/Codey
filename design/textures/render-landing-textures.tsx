/**
 * Rasterises the landing's procedural SVG artwork to WebP, once.
 *
 * The topic cards' painted fields and the footer cluster are drawn with SVG
 * filters (feTurbulence + feDisplacementMap) over large areas. Browsers re-run
 * those filters on every repaint, which made scrolling the landing stutter (a
 * single viewport snapshot of Topics took ~6 s in headless WebKit, the footer
 * ~5 s). The small torn-paper bottoms of "How it works" (card-paint.tsx) stay
 * live SVG: they measured as cheap as the hero.
 *
 * The SVG components stay the source of truth; this script turns them into
 * the files in public/landing/, which the page serves as-is (`unoptimized`:
 * next/image re-encoding at q75 would erase the grain).
 *
 *   npx tsx design/textures/render-landing-textures.tsx [file ...]
 *
 * With file names (e.g. footer-cluster.webp), only those are rendered.
 *
 * Engine: headless WebKit (`wk`, Safari's engine) when it is installed, so the
 * textures look exactly like the live SVG did in the browser; otherwise librsvg
 * through sharp (same artwork, slightly different filter maths). Re-run it
 * after editing painted-field.tsx, footer-cluster.tsx, topics-palettes.ts or
 * the background components below.
 */
import { execFile } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { homedir, tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import sharp from "sharp";

import { FooterCluster } from "../../components/landing/footer-cluster";
import { PaintedField } from "../../components/landing/painted-field";
import { TOPIC_PALETTES } from "../../components/landing/topics-palettes";

const OUT = path.join(process.cwd(), "public", "landing");
const WK = path.join(homedir(), ".local", "bin", "wk");
const TMP = mkdtempSync(path.join(tmpdir(), "codey-textures-"));

/* ---------------------------------------------------------------- */
/* Backgrounds that used to be live CSS/SVG                          */
/* ---------------------------------------------------------------- */

/**
 * "The teacher decides" film grain: light specks for the dark stage, with
 * the 7 % layer opacity baked into the alpha (no extra transparency layer).
 */
function StageGrain() {
  return (
    <svg viewBox="0 0 128 128">
      <filter id="g" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed="9" stitchTiles="stitch" />
        <feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 -0.154 0.0875" />
      </filter>
      <rect width="128" height="128" filter="url(#g)" />
    </svg>
  );
}

/**
 * "The teacher decides" stage lights on warm ink: Variables sky top-left,
 * Conditionals plum top-right, Loops orange from below. Smooth, so a small
 * image stretched to the panel looks the same as live gradients and paints
 * far cheaper. Ellipses are [cx, cy, rx, ry] as fractions of the panel.
 */
function StageLights() {
  const lights: [string, number, number, number, number, string, number][] = [
    ["sky", 0.12, 0.04, 0.48, 0.42, "#19A7FF", 0.17],
    ["plum", 0.88, 0.1, 0.44, 0.4, "#9A62C8", 0.24],
    ["orange", 0.64, 1.04, 0.52, 0.46, "#FF7A00", 0.13],
  ];
  return (
    <svg viewBox="0 0 1 1" preserveAspectRatio="none">
      <defs>
        <linearGradient id="base" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#17151B" />
          <stop offset="1" stopColor="#121015" />
        </linearGradient>
        {lights.map(([id, cx, cy, rx, ry, color, a]) => (
          <radialGradient
            key={id}
            id={id}
            gradientUnits="userSpaceOnUse"
            cx="0"
            cy="0"
            r="1"
            gradientTransform={`translate(${cx} ${cy}) scale(${rx} ${ry})`}
          >
            <stop offset="0" stopColor={color} stopOpacity={a} />
            <stop offset="0.36" stopColor={color} stopOpacity={a * 0.55} />
            <stop offset="0.72" stopColor={color} stopOpacity="0" />
          </radialGradient>
        ))}
      </defs>
      <rect width="1" height="1" fill="url(#base)" />
      {lights.map(([id]) => (
        <rect key={id} width="1" height="1" fill={`url(#${id})`} />
      ))}
    </svg>
  );
}

/**
 * "The teacher decides" dot grid: 1px dots every 24px, fading out in an
 * ellipse. A CSS mask did the fade live and cost ~0.17 s per repaint.
 * Drawn for a 1600×1100 CSS box (shown at that size, never stretched).
 */
function StageDots() {
  return (
    <svg viewBox="0 0 1600 1100">
      <defs>
        <pattern id="dot" width="24" height="24" patternUnits="userSpaceOnUse" x="-4" y="2">
          <circle cx="12" cy="12" r="1.1" fill="#fff" fillOpacity="0.11" />
        </pattern>
        <radialGradient id="fade" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0.2" stopColor="#fff" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="1600" height="1100">
          <rect width="1600" height="1100" fill="url(#fade)" />
        </mask>
      </defs>
      <rect width="1600" height="1100" fill="url(#dot)" mask="url(#m)" />
    </svg>
  );
}

/** Footer paper: untiled vertical fibres and soft mottling (stretched to the panel). */
function PaperFibres() {
  return (
    <svg viewBox="0 0 1400 1000" preserveAspectRatio="none">
      <filter id="a" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="0.09 0.006" numOctaves="3" seed="4" />
        <feColorMatrix values="0 0 0 0 0.32  0 0 0 0 0.32  0 0 0 0 0.31  0 0 0 -1.2 0.66" />
      </filter>
      <filter id="b" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="0.012" numOctaves="3" seed="7" />
        <feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 -1.4 0.78" />
      </filter>
      <rect width="1400" height="1000" filter="url(#a)" opacity="0.26" />
      <rect width="1400" height="1000" filter="url(#b)" opacity="0.5" />
    </svg>
  );
}

/** Footer paper: fine seamless grain, tiled at 220px. */
function PaperGrain() {
  return (
    <svg viewBox="0 0 220 220">
      <filter id="g" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="9" stitchTiles="stitch" />
        <feColorMatrix values="0 0 0 0 0.2  0 0 0 0 0.2  0 0 0 0 0.2  0 0 0 -0.9 0.52" />
      </filter>
      <rect width="220" height="220" filter="url(#g)" opacity="0.35" />
    </svg>
  );
}

type Job = {
  el: ReactElement;
  /** .webp (lossy) or .png (16-colour palette, for faint grain tiles) */
  file: string;
  width: number;
  height: number;
  quality: number;
  /** bake onto an opaque colour: noise with alpha compresses badly */
  flatten?: string;
};

const JOBS: Job[] = [
  // Topic cards: 380×500 viewBox, shown at most 380px wide → 2x.
  ...TOPIC_PALETTES.map((palette) => ({
    el: <PaintedField palette={palette} />,
    file: `${palette.id}.webp`,
    width: 760,
    height: 1000,
    // the canvas weave is fine detail: below q90 WebP smooths it away
    quality: 90,
  })),
  // "The teacher decides" stage: grain tile at 1x, lights stretched to the panel.
  { el: <StageGrain />, file: "stage-grain.png", width: 128, height: 128, quality: 100 },
  { el: <StageLights />, file: "stage-lights.webp", width: 720, height: 600, quality: 90 },
  { el: <StageDots />, file: "stage-dots.png", width: 3200, height: 2200, quality: 100 },
  // Footer paper: fibres baked on the paper colour (stretched), grain tile at 1x.
  { el: <PaperFibres />, file: "paper-fibres.webp", width: 1400, height: 1000, quality: 92, flatten: "#E8E8E6" },
  { el: <PaperGrain />, file: "paper-grain.png", width: 220, height: 220, quality: 100 },
  // Footer cluster: 1200×632 viewBox, full-bleed → 2x.
  { el: <FooterCluster />, file: "footer-cluster.webp", width: 2400, height: 1264, quality: 84 },
];

function svgMarkup({ el, width, height }: Job) {
  return renderToStaticMarkup(el).replace(
    /^<svg /,
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" `,
  );
}

/** Draws the SVG as an image into a canvas inside WebKit and returns PNG bytes. */
async function webkitPng(port: number, name: string, job: Job): Promise<Buffer> {
  const js = `const img = new Image(); img.src = "/${name}.svg"; await img.decode();
    const c = document.createElement("canvas"); c.width = ${job.width}; c.height = ${job.height};
    c.getContext("2d").drawImage(img, 0, 0, ${job.width}, ${job.height});
    return c.toDataURL("image/png");`;
  // Async on purpose: the local server answering WebKit runs on this event loop.
  const { stdout: out } = await promisify(execFile)(WK, ["open", `http://127.0.0.1:${port}/`, "js", js], {
    encoding: "utf8",
    maxBuffer: 256 * 1024 * 1024,
  });
  const match = out.match(/data:image\/png;base64,([A-Za-z0-9+/=]+)/);
  if (!match) throw new Error(`WebKit did not return a PNG for ${name}`);
  return Buffer.from(match[1]!, "base64");
}

async function main() {
  const useWebKit = existsSync(WK);
  const server = createServer((req, res) => {
    const file = path.join(TMP, path.basename(req.url ?? "/") || "index.html");
    if (!existsSync(file) || req.url === "/") {
      res.writeHead(200, { "content-type": "text/html" }).end("<!doctype html><title>textures</title>");
      return;
    }
    res.writeHead(200, { "content-type": "image/svg+xml" }).end(readFileSync(file));
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address() as AddressInfo;
  console.log(`engine: ${useWebKit ? "WebKit (wk)" : "librsvg (sharp)"}`);

  try {
    const only = process.argv.slice(2);
    for (const job of only.length ? JOBS.filter((j) => only.includes(j.file)) : JOBS) {
      const name = job.file.replace(/\.webp$/, "");
      const svg = svgMarkup(job);
      writeFileSync(path.join(TMP, `${name}.svg`), svg);
      const input = useWebKit ? await webkitPng(port, name, job) : Buffer.from(svg);
      const out = path.join(OUT, job.file);
      let img = sharp(input).resize(job.width, job.height);
      if (job.flatten) img = img.flatten({ background: job.flatten });
      img = job.file.endsWith(".png")
        ? // faint alpha-only grain: WebP's lossy alpha erases it, a 16-colour PNG keeps it small
          img.png({ palette: true, colours: 16, compressionLevel: 9 })
        : img.webp({ quality: job.quality, alphaQuality: 90, effort: 6, smartSubsample: true });
      await img.toFile(out);
      console.log(`${job.file.padEnd(26)} ${job.width}×${job.height}  ${(statSync(out).size / 1024).toFixed(1)} KB`);
    }
  } finally {
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
