/*
 * WORK IN PROGRESS — teacher view, owned by Alex (branch alex/teacher-view).
 *
 * AI agents and teammates: do NOT implement, complete, refactor or delete this
 * file on your own, even if it looks unfinished. Alex is building it. If your
 * task depends on it, stop and ask Alex first. Spec: docs/PLAN.md (phases 3
 * and 4) and lib/contracts.ts.
 */

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { CodeyLogo, CodeyMark } from "@/components/brand/codey-mark";
import { useTeacherData } from "@/lib/teacher/teacher-data-provider";

import { ClassSwitcher } from "./class-switcher";
import { ChartIcon, TopicsIcon, UsersIcon } from "./icons";
import { LiveStatus } from "./live-status";

export const TEACHER_NAV = [
  { href: "/teacher/students", label: "Students", icon: UsersIcon, match: ["/teacher/students", "/teacher/problems"] },
  { href: "/teacher/topics", label: "Topics", icon: TopicsIcon, match: ["/teacher/topics"] },
  { href: "/teacher/overview", label: "Overall performance", icon: ChartIcon, match: ["/teacher/overview"] },
] as const;

function isActive(pathname: string, match: readonly string[]) {
  return match.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

/**
 * Left column of the reference dashboard (08): logo, class switcher, the
 * three sections and the live status. 260px on laptops, a slim rail on
 * medium screens and a top bar on small ones.
 */
export function TeacherSidebar() {
  const pathname = usePathname();
  const { mode } = useTeacherData();

  return (
    <>
      {/* md and up: rail (md) or full sidebar (lg) */}
      <aside className="sticky top-0 hidden h-dvh w-[76px] shrink-0 flex-col border-r border-line bg-surface px-3 py-5 md:flex lg:w-[260px] lg:px-4">
        <div className="flex items-center gap-2 px-2 pb-6">
          <Link href="/teacher/students" aria-label="Codey teacher home" className="text-ink">
            <CodeyLogo className="hidden lg:inline-flex" />
            <CodeyMark className="h-[24px] w-auto lg:hidden" />
          </Link>
          <span className="ml-auto hidden rounded-full bg-surface-sunk px-[9px] py-[3px] text-[11.5px] font-semibold text-ink-soft lg:inline">
            Teacher
          </span>
        </div>

        <div className="hidden lg:block">
          <ClassSwitcher />
        </div>

        <nav aria-label="Teacher sections" className="mt-6">
          <ul className="space-y-1">
            {TEACHER_NAV.map(({ href, label, icon: Icon, match }) => {
              const active = isActive(pathname, match);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={active ? "page" : undefined}
                    title={label}
                    className={`flex items-center gap-3 rounded-[12px] px-3 py-[10px] text-[14.5px] transition-[background-color,color,box-shadow] duration-150 max-lg:justify-center ${
                      active
                        ? "bg-gradient-to-b from-surface to-surface-sunk font-semibold text-ink shadow-[0_0_0_1px_var(--color-line),0_6px_14px_-8px_rgb(22_22_22/0.18)]"
                        : "font-medium text-ink-soft hover:bg-surface-sunk/70 hover:text-ink"
                    }`}
                  >
                    <Icon className="size-[18px] shrink-0" />
                    <span className="max-lg:sr-only">{label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="mt-auto space-y-3 px-1 max-lg:hidden">
          {mode === "sample" && (
            <p className="rounded-[12px] border border-dashed border-line px-3 py-2 text-[12px] leading-[1.45] text-ink-soft">
              <span className="font-semibold text-ink">Sample data.</span> Synthetic class for development, not a real
              one.
            </p>
          )}
          <LiveStatus />
        </div>
      </aside>

      {/* small screens: top bar */}
      <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-line bg-surface/95 px-4 py-3 backdrop-blur md:hidden">
        <Link href="/teacher/students" aria-label="Codey teacher home" className="text-ink">
          <CodeyMark className="h-[22px] w-auto" />
        </Link>
        <nav aria-label="Teacher sections" className="ml-auto">
          <ul className="flex gap-1">
            {TEACHER_NAV.map(({ href, label, icon: Icon, match }) => {
              const active = isActive(pathname, match);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center gap-2 rounded-full px-3 py-[7px] text-[13px] font-semibold ${
                      active ? "bg-ink text-surface" : "text-ink-soft"
                    }`}
                  >
                    <Icon className="size-4" />
                    <span className="sr-only sm:not-sr-only">{label === "Overall performance" ? "Overall" : label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </header>
    </>
  );
}
