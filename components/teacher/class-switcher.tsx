/* Teacher view (owner: Alex). Spec: docs/PLAN.md (phases 3 and 4) and lib/contracts.ts. */

"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";

import { useTeacherData } from "@/lib/teacher/teacher-data-provider";

import { Check, ChevronDown } from "./icons";
import { Skeleton } from "./ui";

/** Creates another class (or opens one with its key) without leaving this browser's classes. */
function NewClassLink() {
  return (
    <Link
      href="/teacher/login?add=1"
      className="mt-2 flex w-fit items-center gap-1 rounded-full px-2 py-1 text-[12.5px] font-semibold text-ink-soft transition-[background-color,color] duration-160 ease-calm hover:bg-surface-sunk hover:text-ink"
    >
      + New class or another key
    </Link>
  );
}

/** Picks the class (GET /api/classes). Shows its name and join code. */
export function ClassSwitcher() {
  const { classes, selectedClass, selectClass } = useTeacherData();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  /** Closes the menu and gives focus back to the trigger (keyboard users keep their place). */
  const close = () => {
    setOpen(false);
    triggerRef.current?.focus();
  };

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!classes.data) {
    if (classes.error) {
      return <p className="rounded-[14px] border border-line px-3 py-2 text-[12.5px] text-ink-soft">{classes.error}</p>;
    }
    return <Skeleton className="h-[54px]" />;
  }

  if (!selectedClass) {
    return (
      <div>
        <p className="rounded-[14px] border border-dashed border-line px-3 py-2 text-[12.5px] text-ink-soft">
          No classes yet.
        </p>
        <NewClassLink />
      </div>
    );
  }

  const many = classes.data.length > 1;

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => many && setOpen((v) => !v)}
        aria-expanded={many ? open : undefined}
        aria-controls={many ? menuId : undefined}
        className={`flex w-full items-center gap-3 rounded-[14px] border bg-gradient-to-b from-surface to-surface-sunk/70 px-3 py-[9px] text-left transition-[border-color,box-shadow] duration-160 ease-calm ${
          open ? "border-ink-faint shadow-[0_0_0_3px_rgb(22_22_22/0.06)]" : "border-line"
        } ${many ? "hover:border-ink-faint" : "cursor-default"}`}
      >
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13.5px] font-semibold text-ink">{selectedClass.name}</span>
          <span className="block text-[12px] text-ink-soft">
            {selectedClass.studentCount} students · <span className="font-mono tracking-[0.08em]">{selectedClass.joinCode}</span>
          </span>
        </span>
        {many && (
          <ChevronDown
            className={`size-4 shrink-0 text-ink-soft transition-[rotate] duration-320 ease-calm ${open ? "rotate-180" : ""}`}
          />
        )}
      </button>

      {/* Stays mounted so it opens and closes with the same motion (globals.css .t-pop). */}
      {many && (
        <ul
          id={menuId}
          aria-label="Classes"
          data-open={open}
          inert={!open}
          className="t-pop absolute inset-x-0 top-[calc(100%+6px)] z-30 max-h-[280px] overflow-y-auto rounded-[14px] border border-line bg-surface p-1 shadow-lift"
        >
          {classes.data.map((c) => {
            const active = c.id === selectedClass.id;
            return (
              <li key={c.id}>
                <button
                  type="button"
                  aria-current={active ? "true" : undefined}
                  onClick={() => {
                    selectClass(c.id);
                    close();
                  }}
                  className="flex w-full items-center gap-2 rounded-[10px] px-3 py-2 text-left text-[13px] transition-[background-color,border-color,color] duration-160 ease-calm hover:bg-surface-sunk"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold text-ink">{c.name}</span>
                    <span className="block text-[12px] text-ink-soft">
                      {c.activeSession ? "Session running" : "No active session"} ·{" "}
                      <span className="font-mono">{c.joinCode}</span>
                    </span>
                  </span>
                  {active && <Check className="size-4 text-ink" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <NewClassLink />
    </div>
  );
}
