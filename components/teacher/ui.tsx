/* Teacher view (owner: Alex). Spec: docs/PLAN.md (phases 3 and 4) and lib/contracts.ts. */

import Link from "next/link";
import type { ReactNode } from "react";

import { TopicArt } from "@/components/brand/topic-art";
import type { ProblemType, TopicId } from "@/lib/contracts";
import { TOPIC_LOOK } from "@/lib/teacher/topics";

import { ArrowLeft, Blocks, ChevronRight, Explain } from "./icons";

/*
 * Small building blocks shared by the teacher screens, all on the tokens of
 * app/globals.css: app cards with a 1px line and a soft long shadow, chips
 * with the topic's artwork, one primary button per view.
 *
 * Motion of every control: --ease-calm, 160ms for feedback (DESIGN.md
 * "Dashboard del profe · Movimiento"). A label that changes ("Send" →
 * "Sending…") never changes the button's width: those buttons get a min-width.
 */

export const buttonPrimary =
  "inline-flex h-11 items-center justify-center gap-2 rounded-button bg-ink px-5 text-[14px] font-semibold text-surface transition-[transform,background-color] duration-160 ease-calm hover:bg-[#2a2a2a] active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-ink-faint disabled:active:scale-100";

export const buttonSecondary =
  "inline-flex h-10 items-center justify-center gap-2 rounded-full border border-line bg-surface px-4 text-[13.5px] font-semibold text-ink transition-[border-color,background-color,color,transform] duration-160 ease-calm hover:border-ink-faint active:scale-[0.98] disabled:cursor-not-allowed disabled:text-ink-faint disabled:hover:border-line disabled:active:scale-100";

export const buttonQuiet =
  "inline-flex h-9 items-center justify-center gap-[6px] rounded-full px-3 text-[13px] font-semibold text-ink-soft transition-[background-color,color] duration-160 ease-calm hover:bg-surface-sunk hover:text-ink disabled:cursor-not-allowed disabled:opacity-50";

/** Text fields: 1px line; on focus an ink border and a soft ink ring (no layout change). */
export const fieldClass =
  "w-full rounded-[14px] border border-line bg-surface px-4 py-3 text-[14px] leading-[1.5] text-ink outline-none transition-[border-color,box-shadow] duration-160 ease-calm placeholder:text-ink-faint focus:border-ink focus:shadow-[0_0_0_3px_rgb(22_22_22/0.08)] aria-invalid:border-heat-wrong";

export function Card({ children, className = "", id }: { children: ReactNode; className?: string; id?: string }) {
  return (
    <section id={id} className={`rounded-card border border-line bg-surface shadow-soft ${className}`}>
      {children}
    </section>
  );
}

type Crumb = { label: string; href?: string };

export function PageHeader({
  title,
  subtitle,
  crumbs,
  backHref,
  actions,
  children,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  crumbs?: Crumb[];
  backHref?: string;
  actions?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="mb-7">
      {crumbs && crumbs.length > 0 && (
        <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-3 text-[13px] text-ink-soft">
          {backHref && (
            <>
              <Link
                href={backHref}
                aria-label="Back"
                className="grid size-8 place-items-center rounded-full text-ink transition-[background-color] duration-160 ease-calm hover:bg-surface-sunk"
              >
                <ArrowLeft className="size-4" />
              </Link>
              <span aria-hidden="true" className="h-4 w-px bg-line" />
            </>
          )}
          <ol className="flex min-w-0 flex-wrap items-center gap-[6px]">
            {crumbs.map((crumb, i) => (
              <li key={`${crumb.label}-${i}`} className="flex min-w-0 items-center gap-[6px]">
                {i > 0 && <ChevronRight className="size-3 shrink-0 text-ink-faint" />}
                {crumb.href ? (
                  <Link href={crumb.href} className="truncate font-medium transition-colors duration-160 ease-calm hover:text-ink">
                    {crumb.label}
                  </Link>
                ) : (
                  <span aria-current="page" className="truncate font-medium text-ink">
                    {crumb.label}
                  </span>
                )}
              </li>
            ))}
          </ol>
        </nav>
      )}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-[clamp(1.6rem,2.2vw,2rem)] leading-[1.1] font-[620] tracking-[-0.03em] text-balance text-ink">
            {title}
          </h1>
          {subtitle && <p className="mt-2 max-w-[62ch] text-[15px] leading-[1.5] text-ink-soft">{subtitle}</p>}
        </div>
        {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {children}
    </header>
  );
}

/**
 * The topic's painted artwork as a small tile: the same texture and white
 * glyph as the landing's topic cards (components/brand/topic-art.tsx).
 */
export function TopicTile({
  topicId,
  className = "size-10 rounded-[12px]",
  glyphClass = "w-[56%]",
}: {
  topicId: TopicId;
  className?: string;
  glyphClass?: string;
}) {
  return (
    <span aria-hidden="true" className={`relative isolate block shrink-0 overflow-hidden ${className}`}>
      <TopicArt topic={topicId} sizes="96px" glyphClass={glyphClass} />
    </span>
  );
}

export function TopicChip({ topicId, className = "" }: { topicId: TopicId; className?: string }) {
  const look = TOPIC_LOOK[topicId];
  return (
    <span
      className={`inline-flex items-center gap-[6px] rounded-[10px] border border-line bg-surface py-[3px] pr-[9px] pl-[4px] text-[12px] font-medium whitespace-nowrap text-ink-soft ${className}`}
    >
      <TopicTile topicId={topicId} className="size-4 rounded-[5px]" glyphClass="w-[66%]" />
      {look.label}
    </span>
  );
}

export function TypeChip({ type }: { type: ProblemType }) {
  const Icon = type === "blocks" ? Blocks : Explain;
  return (
    <span className="inline-flex items-center gap-[5px] rounded-[10px] border border-line bg-surface px-[8px] py-[3px] text-[12px] font-medium text-ink-soft">
      <Icon className="size-[13px]" />
      {type === "blocks" ? "Build with blocks" : "Explain the code"}
    </span>
  );
}

export function SimulatedTag() {
  return (
    <span
      title="Simulated student from the demo data"
      className="rounded-[6px] bg-surface-sunk px-[6px] py-[1px] text-[10.5px] font-semibold tracking-[0.02em] text-ink-soft"
    >
      Sim
    </span>
  );
}

/** Calm message for empty and not-yet-available states. */
export function Notice({
  title,
  children,
  action,
  tone = "neutral",
}: {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  tone?: "neutral" | "error";
}) {
  return (
    <div
      role={tone === "error" ? "alert" : undefined}
      className={`t-fade rounded-card border px-6 py-7 ${
        tone === "error" ? "border-heat-wrong/40 bg-surface" : "border-dashed border-line bg-surface/70"
      }`}
    >
      <p className="text-[15px] font-semibold text-ink">{title}</p>
      {children && <div className="mt-[6px] max-w-[60ch] text-[14px] leading-[1.55] text-ink-soft">{children}</div>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/** Inline error under a control, in the wrong-status ink (DESIGN.md "Tintes de estado"). */
export function InlineError({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="t-fade text-[13px] leading-[1.45] font-medium text-[#A3330B]">
      {children}
    </p>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div aria-hidden="true" className={`t-shimmer rounded-[12px] ${className}`} />;
}

/**
 * Opens and closes its content in height without a jump (grid rows 0fr ↔
 * 1fr, .t-collapse in globals.css). The content stays mounted, so its state
 * survives and the closing animates too; closed, it is inert.
 */
export function Collapse({
  open,
  children,
  className = "",
  id,
}: {
  open: boolean;
  children: ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <div id={id} data-open={open} inert={!open} className={`t-collapse ${className}`}>
      <div className="t-collapse-inner">{children}</div>
    </div>
  );
}
