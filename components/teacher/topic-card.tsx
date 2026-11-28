/* Teacher view (owner: Alex). Spec: docs/PLAN.md (phases 3 and 4) and lib/contracts.ts. */

import Image from "next/image";
import Link from "next/link";

import { TopicGlyph } from "@/components/brand/topic-art";
import type { TopicId } from "@/lib/contracts";
import { TOPIC_LOOK } from "@/lib/teacher/topics";

type TopicCardProps = {
  topicId: TopicId;
  /** Problems of this topic in the active session. */
  problemCount: number;
  role: "now" | "before" | null;
  /** Share (0–1) of tries on the topic that ended solved, or null. */
  solvedShare: number | null;
};

/**
 * Topic card of the teacher view: every card is the topic's painted texture
 * with its bold white glyph (the same artwork as the landing's Topics,
 * components/brand/topic-art.tsx) and white text over a soft shade. The topic
 * the class is on now is set apart only by a strong green border (with a gap,
 * like a focus ring) and a "Live" badge with a green dot.
 */
export function TopicCard({ topicId, problemCount, role, solvedShare }: TopicCardProps) {
  const look = TOPIC_LOOK[topicId];
  const current = role === "now";

  return (
    <Link
      href={`/teacher/topics/${topicId}`}
      aria-label={`${look.label}${current ? ", current topic" : role === "before" ? ", previous topic" : ""}`}
      className="group block rounded-card focus-visible:outline-offset-4"
    >
      {/* The card moves, not the link: the pointer never loses its target. */}
      <span
        className={`relative isolate flex h-[300px] flex-col overflow-hidden rounded-card text-white shadow-soft transition-[translate,box-shadow] duration-320 ease-calm group-hover:-translate-y-[3px] group-hover:shadow-lift motion-reduce:group-hover:translate-y-0 ${
          current ? "ring-[3px] ring-green ring-offset-[3px] ring-offset-ground" : ""
        }`}
      >
        {/* painted texture: the whole card */}
        <span aria-hidden="true" className="absolute inset-0 -z-10 overflow-hidden">
          <Image
            src={`/landing/topic-${topicId}.webp`}
            alt=""
            fill
            unoptimized
            sizes="380px"
            className="pointer-events-none object-cover transition-[scale] duration-700 ease-calm group-hover:scale-[1.04] motion-reduce:group-hover:scale-100"
          />
        </span>
        <span
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 -z-10 h-[60%] bg-gradient-to-t from-black/45 via-black/20 to-transparent"
        />

        {/* the glyph, centred on the cover area */}
        <span aria-hidden="true" className="relative grid h-[56%] shrink-0 place-items-center">
          <span className="relative size-[76px]">
            <span className="absolute -inset-[18%] translate-y-[8%] rounded-full bg-[radial-gradient(closest-side,rgb(0_0_0/0.15),transparent)]" />
            <span className="relative block size-full transition-[scale] duration-500 ease-calm group-hover:scale-[1.06] motion-reduce:group-hover:scale-100">
              <TopicGlyph topic={topicId} />
            </span>
          </span>
          {role && (
            <span className="absolute top-4 right-4 flex items-center gap-[6px] rounded-full bg-white px-[10px] py-[3px] text-[11.5px] font-semibold text-ink shadow-[0_2px_8px_-2px_rgb(22_22_22/0.2)]">
              {current && (
                <span className="relative flex size-[7px]">
                  <span className="absolute inset-0 animate-ping rounded-full bg-green opacity-60 motion-reduce:animate-none" />
                  <span className="relative size-[7px] rounded-full bg-green" />
                </span>
              )}
              {current ? "Live" : "Before"}
            </span>
          )}
        </span>

        <span className="flex flex-1 flex-col justify-end px-5 pt-4 pb-5">
          <span className="block text-[19px] leading-[1.15] font-semibold tracking-[-0.02em]">{look.label}</span>
          <span className="mt-1 block text-[13px] text-white/90">
            {problemCount === 0
              ? "Not in this session yet"
              : `${problemCount} ${problemCount === 1 ? "problem" : "problems"} in this session`}
          </span>
          <span className="mt-2 block text-[12.5px] text-white/85 tabular-nums">
            {solvedShare === null ? look.blurb : `${Math.round(solvedShare * 100)}% of tries solved`}
          </span>
        </span>
      </span>
    </Link>
  );
}
