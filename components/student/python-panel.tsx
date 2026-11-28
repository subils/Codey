import type { ReactNode } from "react";

import type { BlockStatus } from "@/lib/contracts";
import { EMPTY_SLOT, type ProgramLine } from "@/lib/student/blockly-shared";

import { ArrowDown, Bulb, Character } from "./visuals";

/*
 * The live Python of the blocks sheet. Each line inherits the status of the
 * block that produced it: a dot in the gutter for ok, a tomato tint and a
 * label for incorrect, faded for unnecessary. The hint (after 3 incorrect
 * blocks in a row) and the solved card live at the bottom.
 */

const TOKEN = /("(?:[^"\\]|\\.)*")|\b(for|in|if|else|elif|while|and|or|not|True|False|pass)\b|\b(range|print)\b|(\b\d+(?:\.\d+)?\b)|(___)/g;

function highlight(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(TOKEN)) {
    const at = m.index ?? 0;
    if (at > last) out.push(text.slice(last, at));
    const [token, str, kw, builtin, num, slot] = m;
    const cls = str
      ? "text-[#A64F00]"
      : kw
        ? "font-semibold text-[#6A3BA6]"
        : builtin
          ? "text-[#0A5E99]"
          : num
            ? "text-[#0B63F3]"
            : slot === EMPTY_SLOT
              ? "rounded-[4px] bg-surface-sunk px-[3px] text-ink-faint"
              : "";
    out.push(
      <span key={at} className={cls}>
        {token}
      </span>,
    );
    last = at + token.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function PythonPanel({
  lines,
  statuses,
  hint,
  hintsShown,
  sample,
  solved,
  hasNext,
  onNext,
  threshold,
}: {
  lines: ProgramLine[];
  statuses: Map<string, BlockStatus> | null;
  hint: string | null;
  hintsShown: number;
  sample: boolean;
  solved: boolean;
  hasNext: boolean;
  onNext: () => void;
  threshold: number;
}) {
  const seen = new Set<string>();
  return (
    <section aria-label="Your Python" className="flex min-h-0 flex-col overflow-hidden rounded-[18px] border border-line bg-surface">
      <div className="flex h-12 flex-none items-center gap-2 border-b border-line px-4">
        <h3 className="text-[14px] font-semibold">Your Python</h3>
        <span className="ml-auto text-[13px] text-ink-faint">made from your blocks</span>
      </div>

      <div className="student-code min-h-0 flex-1 overflow-y-auto overscroll-contain py-3">
        {lines.length === 0 ? (
          <p className="px-4 py-2 text-[14px] leading-[1.5] text-ink-soft">
            Your blocks turn into Python here, line by line, as you build.
          </p>
        ) : (
          <ol className="font-mono text-[15px] leading-[1.75]">
            {lines.map((line, i) => {
              const status = line.blockId ? statuses?.get(line.blockId) : undefined;
              const first = line.blockId ? !seen.has(line.blockId) : true;
              if (line.blockId) seen.add(line.blockId);
              return (
                <li
                  key={i}
                  className={`grid grid-cols-[28px_18px_minmax(0,1fr)_auto] items-center pr-4 pl-2 ${
                    status === "incorrect" ? "bg-[#FFF0EA]" : ""
                  } ${status === "unnecessary" ? "text-ink-soft" : ""}`}
                >
                  <span className="pr-2 text-right text-[13px] text-ink-faint tabular-nums">{i + 1}</span>
                  <span className="flex justify-center" aria-hidden="true">
                    {status === "ok" && <i className="size-[7px] rounded-full bg-heat-right" />}
                    {status === "incorrect" && <i className="size-[9px] rounded-full bg-heat-wrong shadow-[0_0_0_3px_#FFD9CB]" />}
                    {status === "unnecessary" && <i className="size-[9px] rounded-full border-[1.5px] border-dashed border-ink-faint" />}
                  </span>
                  <code className="overflow-hidden text-ellipsis whitespace-pre">{highlight(line.text)}</code>
                  <span className="pl-3 font-sans text-[12px] font-semibold whitespace-nowrap">
                    {first && status === "incorrect" && <span className="text-[#A3330B]">Not right yet</span>}
                    {first && status === "unnecessary" && <span className="text-ink-soft">Not needed</span>}
                    {status && <span className="sr-only">{status === "ok" ? "Right" : ""}</span>}
                  </span>
                </li>
              );
            })}
          </ol>
        )}
      </div>

      {solved ? (
        <div className="student-rise m-3 flex flex-none items-center gap-4 rounded-[16px] bg-[#FDE8F3] p-4">
          <Character shape="flower" color="#FF6FB5" mood="solved" className="size-14 flex-none" />
          <div className="min-w-0 flex-1">
            <p className="text-[16px] font-semibold">{lines.length ? "Solved!" : "Solved earlier"}</p>
            <p className="mt-[2px] text-[14px] leading-[1.45] text-ink-soft">
              {lines.length ? "Your program does what the problem asks." : "Build it again here if you want to practise."}
            </p>
          </div>
          <button
            type="button"
            onClick={onNext}
            className="flex h-10 flex-none items-center gap-2 rounded-[12px] bg-ink px-4 text-[14px] font-medium text-white transition-colors hover:bg-black"
          >
            {hasNext ? "Next problem" : "Back to the session"}
            <ArrowDown className={`size-[14px] ${hasNext ? "" : "rotate-180"}`} />
          </button>
        </div>
      ) : hint ? (
        <div className="student-rise m-3 flex-none rounded-[16px] bg-ink p-4 text-white" role="status">
          <p className="flex items-center gap-2 text-[14px] font-semibold">
            <Bulb className="size-4" /> Hint
            {sample && (
              <span className="ml-auto rounded-full border border-dashed border-white/40 px-2 py-[1px] text-[12px] font-medium text-white/70">
                Sample
              </span>
            )}
          </p>
          <p className="mt-2 text-[15px] leading-[1.5] text-white/90">{hint}</p>
        </div>
      ) : (
        <p className="m-3 flex-none rounded-[14px] bg-canvas-app px-4 py-3 text-[13px] leading-[1.45] text-ink-soft">
          {hintsShown > 0
            ? `You've had ${hintsShown} ${hintsShown === 1 ? "hint" : "hints"} on this problem.`
            : `Stuck? After ${threshold} blocks in a row that need another look, Codey sends a hint. Never the answer.`}
        </p>
      )}
    </section>
  );
}
