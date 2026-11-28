"use client";

import type { WrappedCard } from "@/lib/contracts";

/*
 * "Download the group photo": draws the photo card on a canvas and saves it
 * as a PNG. The characters are the SVGs already on screen (serialized, so
 * they are pixel-identical); the text uses the page's own Figtree, which a
 * canvas can draw once the document fonts are loaded.
 */

type PhotoCard = Extract<WrappedCard, { kind: "photo" }>;

const W = 1600;
const H = 1000;
const GROUND = "#F8F4F2";
const INK = "#161616";
const SOFT = "#5E5853";

function loadSvg(svg: SVGSVGElement): Promise<HTMLImageElement> {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.setAttribute("width", "256");
  clone.setAttribute("height", "256");
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)], { type: "image/svg+xml" }));
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = (error) => {
      URL.revokeObjectURL(url);
      reject(error);
    };
    image.src = url;
  });
}

export async function downloadGroupPhoto(card: PhotoCard, root: ParentNode = document): Promise<void> {
  await document.fonts.ready;
  const family = getComputedStyle(document.body).fontFamily;
  const svgs = [...root.querySelectorAll<SVGSVGElement>("[data-photo-avatar] svg")];
  const images = await Promise.all(svgs.map(loadSvg));

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.fillStyle = GROUND;
  ctx.fillRect(0, 0, W, H);

  // The cast, in rows like a class photo.
  const n = Math.max(images.length, 1);
  const perRow = Math.min(n, n > 24 ? 10 : n > 12 ? 8 : 6);
  const rows = Math.ceil(n / perRow);
  const size = Math.min(150, Math.floor(1360 / perRow) - 14, Math.floor(520 / rows) - 30);
  const top = 90;
  images.forEach((image, i) => {
    const row = Math.floor(i / perRow);
    const inRow = Math.min(perRow, n - row * perRow);
    const col = i % perRow;
    const rowWidth = inRow * (size + 14) - 14;
    const x = (W - rowWidth) / 2 + col * (size + 14);
    const y = top + row * (size + 34);
    ctx.drawImage(image, x, y, size, size);
    const person = card.people[i];
    if (person?.name) {
      ctx.fillStyle = SOFT;
      ctx.font = `500 ${Math.max(14, Math.round(size / 7))}px ${family}`;
      ctx.textAlign = "center";
      ctx.fillText(person.name.split(/\s+/)[0], x + size / 2, y + size + 22, size + 10);
    }
  });

  ctx.textAlign = "center";
  ctx.fillStyle = INK;
  ctx.font = `620 84px ${family}`;
  ctx.fillText("See you next class.", W / 2, 800);
  ctx.fillStyle = SOFT;
  ctx.font = `500 30px ${family}`;
  const date = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" }).format(new Date(card.date));
  ctx.fillText(`${card.className} · ${date}`, W / 2, 860);
  ctx.font = `600 24px ${family}`;
  ctx.fillText("Codey Wrapped", W / 2, 940);

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) return;
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `codey-wrapped-${card.date.slice(0, 10)}.png`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
