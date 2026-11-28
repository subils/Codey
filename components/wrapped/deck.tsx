"use client";

import { useState, type CSSProperties, type ReactNode } from "react";

import { CodeyMark } from "@/components/brand/codey-mark";
import type { WrappedData } from "@/lib/contracts";

import { CardView, fieldOf, fieldStyle } from "./cards";
import "./wrapped.css";

/*
 * The stage of Codey Wrapped: the card at `step` fills the screen; when the
 * step changes, the new field wipes in over the previous one (a clip-path
 * curtain, upwards going forward and downwards going back). Shared by the
 * teacher's presenter and the students' audience view: `footer` is the only
 * difference (controls, or "Following your teacher").
 */

type Layer = { id: number; step: number; enter: "next" | "back" | null };

export function WrappedDeck({ data, step, footer }: { data: WrappedData; step: number; footer: ReactNode }) {
  const index = Math.max(0, Math.min(step, data.cards.length - 1));
  const [layers, setLayers] = useState<Layer[]>([{ id: 0, step: index, enter: null }]);
  const [shown, setShown] = useState(index);

  // A new step stacks a new layer on top; the old one leaves once covered.
  if (shown !== index) {
    setShown(index);
    setLayers((prev) => [
      ...prev.slice(-1),
      { id: (prev.at(-1)?.id ?? 0) + 1, step: index, enter: index > shown ? "next" : "back" },
    ]);
  }

  const card = data.cards[index];
  if (!card) return null;
  const current = fieldOf(card);

  return (
    <div className="w-stage" style={fieldStyle(current)} role="region" aria-roledescription="slideshow" aria-label="Codey Wrapped">
      {layers.map((layer, i) => {
        const layerCard = data.cards[layer.step];
        if (!layerCard) return null;
        const top = i === layers.length - 1;
        return (
          <section
            key={layer.id}
            className="w-layer"
            data-enter={top ? (layer.enter ?? undefined) : undefined}
            style={fieldStyle(fieldOf(layerCard)) as CSSProperties}
            aria-hidden={top ? undefined : true}
            inert={!top}
            onAnimationEnd={(event) => {
              if (top && event.target === event.currentTarget) setLayers((prev) => prev.slice(-1));
            }}
            aria-roledescription="slide"
            aria-label={`${layer.step + 1} of ${data.cards.length}`}
          >
            <header className="mb-[clamp(16px,3vh,36px)] shrink-0">
              <div className="w-progress flex gap-[6px]" aria-hidden="true">
                {data.cards.map((c, k) => (
                  <span key={`${c.kind}-${k}`} className="h-[5px] flex-1" data-done={k <= layer.step} />
                ))}
              </div>
              <div className="mt-[clamp(10px,1.8vh,18px)] flex items-center gap-3 text-[clamp(13px,1vw,15px)] font-semibold">
                <CodeyMark className="h-[18px] w-auto" />
                <span>Codey Wrapped</span>
                <span className="truncate font-medium text-[var(--w-soft)]">{data.className}</span>
                <span className="ml-auto flex items-center gap-2">
                  {"generic" in layerCard && layerCard.generic && (
                    <span className="rounded-full border border-current/30 px-3 py-1 text-[12px] font-medium text-[var(--w-soft)]">
                      {data.copySource === "template"
                        ? "Codey’s template text: the AI was unavailable"
                        : "Some of this text is Codey’s template"}
                    </span>
                  )}
                  {data.simulated && (
                    <span className="rounded-full border border-current/30 px-3 py-1 text-[12px] font-medium text-[var(--w-soft)]">
                      Simulated class
                    </span>
                  )}
                </span>
              </div>
            </header>
            <div className="flex min-h-0 flex-1 flex-col">
              <CardView card={layerCard} />
            </div>
          </section>
        );
      })}
      {footer}
    </div>
  );
}
