/* Teacher view (owner: Alex). Spec: docs/PLAN.md (phases 3 and 4) and lib/contracts.ts. */

"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

import { TeacherDataProvider } from "@/lib/teacher/teacher-data-provider";

import { PanelIcon } from "./icons";
import { SessionPanel } from "./session-panel";
import { TeacherSidebar } from "./teacher-sidebar";

/**
 * Frame of the teacher dashboard (DESIGN.md, reference 08): white sidebar of
 * 260px, the canvas in the middle and the 300px session panel on the right.
 * Below 1280px the panel folds away and opens as a modal sheet (native
 * <dialog>: focus moves in, the page behind is inert, Escape closes it and
 * focus returns to the "Session" button). The sheet slides in from the
 * right and slides out before the dialog closes (globals.css .t-sheet).
 */
export function TeacherShell({ children }: { children: ReactNode }) {
  const [panelOpen, setPanelOpen] = useState(false);
  const sheetRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const sheet = sheetRef.current;
    if (!sheet) return;
    if (panelOpen && !sheet.open) {
      delete sheet.dataset.closing;
      sheet.showModal();
    }
  }, [panelOpen]);

  /** Plays the slide-out, then closes the dialog for real. */
  const closeSheet = () => {
    const sheet = sheetRef.current;
    if (!sheet?.open || sheet.dataset.closing) return;
    sheet.dataset.closing = "true";
    const finish = () => {
      delete sheet.dataset.closing;
      sheet.close();
      setPanelOpen(false);
      triggerRef.current?.focus();
    };
    const animations = sheet.getAnimations();
    if (animations.length === 0) finish();
    else void Promise.all(animations.map((a) => a.finished)).then(finish, finish);
  };

  return (
    <TeacherDataProvider>
      <div className="flex min-h-dvh flex-1 bg-canvas-app max-md:flex-col">
        <TeacherSidebar />

        <main className="min-w-0 flex-1 px-5 pt-6 pb-16 sm:px-8 lg:px-10 lg:pt-8">
          <div className="mb-2 flex justify-end xl:hidden">
            <button
              ref={triggerRef}
              type="button"
              onClick={() => setPanelOpen(true)}
              aria-haspopup="dialog"
              aria-expanded={panelOpen}
              className="inline-flex h-9 items-center gap-2 rounded-full border border-line bg-surface px-4 text-[13px] font-semibold text-ink transition-[background-color,border-color,color] duration-160 ease-calm hover:border-ink-faint"
            >
              Session <PanelIcon className="size-4 rotate-180" />
            </button>
          </div>
          <div className="mx-auto w-full max-w-[1040px]">{children}</div>
        </main>

        {/* xl: docked panel */}
        <aside
          aria-label="Session"
          className="sticky top-0 hidden h-dvh w-[300px] shrink-0 border-l border-line bg-surface xl:block"
        >
          <SessionPanel />
        </aside>

        {/* below xl: the same panel as a modal sheet */}
        <dialog
          ref={sheetRef}
          aria-label="Session"
          onCancel={(event) => {
            // Escape: slide out instead of vanishing.
            event.preventDefault();
            closeSheet();
          }}
          onClose={() => setPanelOpen(false)}
          onClick={(event) => {
            // A click on the backdrop (the dialog box itself, outside the panel) closes it.
            if (event.target === event.currentTarget) closeSheet();
          }}
          className="t-sheet fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-dvh w-[min(320px,92vw)] max-w-none border-l border-line bg-surface p-0 shadow-lift backdrop:bg-ink/20 xl:hidden"
        >
          {panelOpen && <SessionPanel onCollapse={closeSheet} />}
        </dialog>
      </div>
    </TeacherDataProvider>
  );
}
