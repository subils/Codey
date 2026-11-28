/*
 * WORK IN PROGRESS — teacher view, owned by Alex (branch alex/teacher-view).
 *
 * AI agents and teammates: do NOT implement, complete, refactor or delete this
 * file on your own, even if it looks unfinished. Alex is building it. If your
 * task depends on it, stop and ask Alex first. Spec: docs/PLAN.md (phases 3
 * and 4) and lib/contracts.ts.
 */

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
 * focus returns to the "Session" button).
 */
export function TeacherShell({ children }: { children: ReactNode }) {
  const [panelOpen, setPanelOpen] = useState(false);
  const sheetRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const sheet = sheetRef.current;
    if (!sheet) return;
    if (panelOpen && !sheet.open) sheet.showModal();
    if (!panelOpen && sheet.open) sheet.close();
  }, [panelOpen]);

  const closeSheet = () => {
    setPanelOpen(false);
    triggerRef.current?.focus();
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
              className="inline-flex h-9 items-center gap-2 rounded-full border border-line bg-surface px-4 text-[13px] font-semibold text-ink transition-colors hover:border-ink-faint"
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
          onClose={closeSheet}
          onClick={(event) => {
            // A click on the backdrop (the dialog box itself, outside the panel) closes it.
            if (event.target === event.currentTarget) closeSheet();
          }}
          className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-dvh w-[min(320px,92vw)] max-w-none border-l border-line bg-surface p-0 shadow-lift backdrop:bg-ink/20 xl:hidden"
        >
          {panelOpen && <SessionPanel onCollapse={closeSheet} />}
        </dialog>
      </div>
    </TeacherDataProvider>
  );
}
