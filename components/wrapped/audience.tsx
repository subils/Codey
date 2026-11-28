"use client";

import { useEffect, useState, type CSSProperties } from "react";

import { Character } from "@/components/student/visuals";
import { avatarFor } from "@/lib/avatar";
import type { WrappedData, WrappedPointer } from "@/lib/contracts";
import { getWrapped } from "@/lib/student/api";

import { WrappedDeck } from "./deck";
import { downloadGroupPhoto } from "./photo";

/*
 * The students' side of Codey Wrapped. The waiting screen's 3 s polling
 * brings the pointer (session, step, revision); this view loads the Wrapped
 * once per revision and shows the card the teacher is projecting. While the
 * teacher previews it (step -1), a waiting card.
 */

const CAST = [
  { shape: "stack", color: "#B48ADB", r: -8 },
  { shape: "circle", color: "#FFC40D", r: 6 },
  { shape: "flower", color: "#FF6FB5", r: -3 },
  { shape: "hexagon", color: "#19A7FF", r: 9 },
] as const;

export function WrappedAudience({
  pointer,
  studentName,
  preview = false,
}: {
  pointer: WrappedPointer;
  studentName: string;
  /** Development preview (`/student?preview=wrapped&step=N`): the fixture instead of the API. */
  preview?: boolean;
}) {
  const [loaded, setLoaded] = useState<{ key: string; data: WrappedData } | null>(null);
  const key = `${pointer.sessionId}:${pointer.revision}`;

  useEffect(() => {
    if (pointer.step < 0) return;
    let cancelled = false;
    let retry: ReturnType<typeof setTimeout> | null = null;
    const load = async () => {
      const result = preview
        ? { ok: true as const, data: (await import("@/lib/student/preview")).previewWrapped() }
        : await getWrapped(pointer.sessionId);
      if (cancelled) return;
      if (result.ok) setLoaded({ key, data: result.data });
      else retry = setTimeout(load, 3000);
    };
    void load();
    return () => {
      cancelled = true;
      if (retry) clearTimeout(retry);
    };
  }, [key, pointer.sessionId, pointer.step, preview]);

  const data = loaded?.key === key ? loaded.data : null;
  // Keep showing the previous revision while the new one loads (no flash).
  const shown = data ?? (loaded?.data.sessionId === pointer.sessionId ? loaded.data : null);

  if (pointer.step < 0 || !shown) return <Coming name={studentName} loading={pointer.step >= 0} />;

  const card = shown.cards[Math.min(pointer.step, shown.cards.length - 1)];
  return (
    <WrappedDeck
      data={shown}
      step={pointer.step}
      footer={
        <div className="absolute bottom-[clamp(16px,3vh,28px)] left-1/2 z-10 flex -translate-x-1/2 items-center gap-3 rounded-full bg-[var(--w-ink)] py-2 pr-2 pl-4 text-[14px] font-semibold text-[var(--w-field)] shadow-[0_2px_4px_rgb(22_22_22/0.1),0_24px_48px_-16px_rgb(22_22_22/0.4)]">
          <span className="w-ping size-2 rounded-full bg-[var(--w-field)]" aria-hidden="true" />
          <span className="pr-2">Following your teacher</span>
          {card?.kind === "photo" && (
            <button
              type="button"
              onClick={() => {
                const layer = document.querySelector(".w-stage section.w-layer:last-of-type") ?? document;
                void downloadGroupPhoto(card, layer).catch((e) => console.error("[wrapped] photo:", e));
              }}
              className="inline-flex h-9 items-center rounded-full bg-[var(--w-field)] px-4 text-[13px] font-semibold text-[var(--w-ink)] transition-transform duration-160 active:scale-[0.97]"
            >
              Save the photo
            </button>
          )}
        </div>
      }
    />
  );
}

/** The teacher is checking the Wrapped before showing it. */
function Coming({ name, loading }: { name: string; loading: boolean }) {
  const you = avatarFor(name);
  return (
    <div className="w-stage flex flex-col items-center justify-center px-6 text-center" style={{ "--w-field": "#161616", "--w-ink": "#fff" } as CSSProperties}>
      <div className="flex items-end gap-3" aria-hidden="true">
        {CAST.slice(0, 2).map((c, i) => (
          <span key={i} className="w-breathe block" style={{ "--d": i * 300, "--r": `${c.r}deg` } as CSSProperties}>
            <Character shape={c.shape} color={c.color} mood="calm" className="size-[clamp(56px,7vw,96px)]" />
          </span>
        ))}
        <span className="w-breathe block" style={{ "--d": 600 } as CSSProperties}>
          <Character shape={you.shape} color={you.color} mood="attentive" className="size-[clamp(80px,10vw,140px)]" label="You" />
        </span>
        {CAST.slice(2).map((c, i) => (
          <span key={i} className="w-breathe block" style={{ "--d": 900 + i * 300, "--r": `${c.r}deg` } as CSSProperties}>
            <Character shape={c.shape} color={c.color} mood="calm" className="size-[clamp(56px,7vw,96px)]" />
          </span>
        ))}
      </div>
      <h1 role="status" className="mt-[6vh] text-[clamp(40px,6vw,96px)] leading-[0.95] font-[620] tracking-[-0.045em] text-balance">
        Your class Wrapped is coming
      </h1>
      <p className="mt-5 max-w-[40ch] text-[clamp(17px,1.6vw,22px)] leading-[1.45] font-medium text-white/85">
        {loading ? "Loading it…" : "Your teacher is getting it ready. Eyes on the board: it starts on every screen at once."}
      </p>
    </div>
  );
}
