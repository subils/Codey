/**
 * Real Codey UI fragments that peek out of the "How it works" cards, built in
 * HTML/CSS at small scale (like the app fragments in design/inspo/03, styled
 * after the dashboard in design/inspo/08). Decorative previews: the card text
 * carries the meaning, so they are aria-hidden.
 *
 * Problems, solution lines and misconceptions come from supabase/bank/loops.json.
 * Counts are synthetic and labelled "Sample class".
 */
import { Blocks, Bulb, Check, ChevronDown, Explain, Spark, Users } from "./icons";
import { SUM_TO_N, heatFill, percent } from "./sample-class";

const panel =
  "rounded-[14px] border border-black/[0.06] bg-white shadow-[0_1px_2px_rgb(22_22_22/0.05),0_18px_40px_-14px_rgb(40_44_80/0.28)]";

/* ------------------------------------------------------------------ */
/* 1. The teacher picks a topic                                        */
/* ------------------------------------------------------------------ */

const TOPICS = [
  { name: "Variables", color: "#19A7FF" },
  { name: "Conditionals", color: "#9A62C8" },
  { name: "Loops", color: "#FF7A00", selected: true },
];

const PICKS = [
  { kind: "blocks", title: "Sum from 1 to n", why: "Does range include its end?" },
  { kind: "blocks", title: "Factorial", why: "A product starts at 1, not 0" },
  { kind: "blocks", title: "Times table", why: "Print inside or after the loop" },
  { kind: "explain", title: "Sum with range(n)", why: "range(n) starts at 0" },
] as const;

export function TopicPickerFragment() {
  return (
    <div aria-hidden="true" className="absolute inset-x-0 top-0 h-[420px] select-none">
      {/* Topic picker */}
      <div className={`${panel} absolute top-0 left-[6.5%] w-[60%] px-[14px] pt-[12px] pb-[14px]`}>
        <div className="flex items-center gap-[8px]">
          <span className="grid size-[22px] place-items-center rounded-[7px] bg-[#FFF1E3] text-[#E06A00]">
            <Blocks className="size-[12px]" />
          </span>
          <span className="text-[12px] font-semibold tracking-[-0.01em]">New session</span>
          <ChevronDown className="ml-auto size-[13px] text-ink-faint" />
        </div>
        <p className="mt-[14px] text-[10.5px] font-medium text-ink-faint">Topic</p>
        <ul className="mt-[6px] space-y-[3px]">
          {TOPICS.map((t) => (
            <li
              key={t.name}
              className={`flex h-[27px] items-center gap-[8px] rounded-[8px] px-[8px] text-[11.5px] ${
                t.selected ? "bg-[#FFF1E3] font-semibold text-ink" : "text-ink-soft"
              }`}
            >
              <span className="size-[8px] rounded-[3px]" style={{ background: t.color }} />
              {t.name}
              {t.selected ? <Check className="ml-auto size-[12px] text-[#E06A00]" /> : null}
            </li>
          ))}
        </ul>
        <p className="mt-[12px] text-[10.5px] font-medium text-ink-faint">Class code</p>
        <p className="mt-[4px] font-mono text-[11px] tracking-[0.18em] text-ink">DEMO01</p>
      </div>

      {/* Problems the AI picked from the bank */}
      <div className={`${panel} absolute top-[86px] left-[31%] w-[64%] px-[14px] pt-[12px] pb-[12px]`}>
        <div className="flex items-center gap-[8px]">
          <span className="grid size-[22px] place-items-center rounded-[7px] bg-ink text-white">
            <Spark className="size-[12px]" />
          </span>
          <span className="text-[12px] font-semibold tracking-[-0.01em]">AI picked 4 problems</span>
        </div>
        <p className="mt-[12px] text-[10.5px] font-medium text-ink-faint">Loops · from the bank</p>
        <ul className="mt-[6px] space-y-[9px]">
          {PICKS.map((p) => (
            <li key={p.title} className="flex gap-[8px]">
              <span className="mt-[1px] text-ink-faint">
                {p.kind === "blocks" ? <Blocks className="size-[12px]" /> : <Explain className="size-[12px]" />}
              </span>
              <span className="min-w-0">
                <span className="block text-[11.5px] leading-[1.25] font-semibold">{p.title}</span>
                <span className="block text-[10.5px] leading-[1.35] text-ink-soft">{p.why}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 2. Students build with blocks                                       */
/* ------------------------------------------------------------------ */

const VAR = "#19A7FF";
const LOOP = "#FF7A00";
const OUT = "#6E6A86";

/** A Scratch-like statement block with a top notch and a bottom tab. */
function Block({
  color,
  children,
  wrong = false,
}: {
  color: string;
  children: React.ReactNode;
  wrong?: boolean;
}) {
  return (
    <div className="relative w-max">
      <div
        className={`relative z-[1] flex h-[24px] items-center rounded-[5px] pr-[9px] pl-[8px] font-mono text-[10px] whitespace-pre text-white ${
          wrong ? "ring-2 ring-[#FF5A1E] ring-offset-[1.5px] ring-offset-white" : ""
        }`}
        style={{ background: color, boxShadow: "inset 0 -2px 0 rgb(0 0 0 / 0.14)" }}
      >
        {children}
      </div>
      {/* bottom tab that snaps into the next block */}
      <span
        className="absolute top-[22px] left-[10px] z-[2] h-[5px] w-[14px] rounded-b-[3px]"
        style={{ background: color }}
      />
    </div>
  );
}

function Kw({ children }: { children: React.ReactNode }) {
  return <span className="text-[#9A62C8]">{children}</span>;
}
function Num({ children }: { children: React.ReactNode }) {
  return <span className="text-[#0B63F3]">{children}</span>;
}

export function BlocksFragment() {
  return (
    <div aria-hidden="true" className="absolute inset-x-0 top-0 h-[420px] select-none">
      {/* Live Python, behind */}
      <div className={`${panel} absolute top-0 left-[35%] w-[60%] rotate-[4deg] px-[10px] pt-[10px] pb-[12px]`}>
        <div className="flex items-center justify-between text-[10.5px] font-medium text-ink-faint">
          Python
          <span className="flex items-center gap-[4px] text-[9.5px]">
            <span className="size-[5px] rounded-full bg-ink" />
            live
          </span>
        </div>
        <pre className="mt-[7px] font-mono text-[9.5px] leading-[18px] text-ink">
          {[
            <>n = <Num>5</Num></>,
            <><Kw>for</Kw> i <Kw>in</Kw> range(<Num>1</Num>, n + <Num>1</Num>):</>,
            <>    total = <Num>0</Num></>,
            <>    total = total + i</>,
            <>print(total)</>,
          ].map((line, i) => (
            <div
              key={i}
              className={`-mx-[10px] flex gap-[8px] px-[10px] ${i === 2 ? "bg-[#FF5A1E]/12 shadow-[inset_2px_0_0_#FF5A1E]" : ""}`}
            >
              <span className="w-[8px] text-right text-ink-faint/70">{i + 1}</span>
              <span className="whitespace-pre">{line}</span>
            </div>
          ))}
        </pre>
      </div>

      {/* Blocks workspace, in front */}
      <div className={`${panel} absolute top-[86px] left-[4%] w-[66%] -rotate-[3deg] px-[10px] pt-[9px] pb-[12px]`}>
        <div className="flex items-center gap-[6px] text-[10.5px] font-medium text-ink-faint">
          <Blocks className="size-[12px]" />
          Sum from 1 to n
        </div>
        <div
          className="mt-[8px] space-y-[1px] rounded-[9px] p-[8px]"
          style={{
            backgroundColor: "#F7F6F4",
            backgroundImage: "radial-gradient(rgb(22 22 22 / 0.09) 0.8px, transparent 0.8px)",
            backgroundSize: "10px 10px",
          }}
        >
          <Block color={VAR}>n = 5</Block>
          {/* C-shaped loop block */}
          <div className="relative w-max">
            <div
              className="relative z-[1] flex h-[24px] items-center rounded-t-[5px] rounded-br-[5px] pr-[9px] pl-[8px] font-mono text-[10px] text-white"
              style={{ background: LOOP }}
            >
              for i in range(1, n + 1):
            </div>
            <div className="flex">
              <span className="w-[12px]" style={{ background: LOOP }} />
              <div className="space-y-[1px] py-[3px] pl-[2px]">
                <Block color={VAR} wrong>
                  total = 0
                </Block>
                <Block color={VAR}>total = total + i</Block>
              </div>
            </div>
            <div
              className="h-[11px] w-[64px] rounded-b-[5px] rounded-tr-[5px]"
              style={{ background: LOOP, boxShadow: "inset 0 -2px 0 rgb(0 0 0 / 0.14)" }}
            />
          </div>
          <Block color={OUT}>print(total)</Block>
        </div>
      </div>

      {/* Hint after three wrong blocks in a row, pointing at the flagged block */}
      <div className="absolute top-[190px] left-[45%] w-[51%] rounded-[12px] bg-ink px-[11px] pt-[9px] pb-[10px] text-white shadow-[0_16px_32px_-12px_rgb(22_22_22/0.5)]">
        <span className="absolute top-[14px] -left-[4px] size-[10px] rotate-45 rounded-[2px] bg-ink" />
        <div className="flex items-center gap-[5px] text-[10.5px] font-semibold">
          <Bulb className="size-[12px] text-[#FFC40D]" />
          Hint
          <span className="ml-auto text-[9.5px] font-medium text-white/60">3 wrong in a row</span>
        </div>
        <p className="mt-[5px] text-[10.5px] leading-[1.4] text-white/85">
          How many times does <code className="text-white">total = 0</code> run now?
        </p>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 3. The class lights up                                              */
/* ------------------------------------------------------------------ */

export function HeatmapFragment() {
  return (
    <div aria-hidden="true" className="absolute inset-x-0 top-0 h-[420px] select-none">
      <div className={`${panel} absolute top-[22px] left-[8%] w-[104%] overflow-hidden rounded-r-none`}>
        <div className="grid grid-cols-[30px_1fr_92px] border-b border-black/[0.06] bg-[#FAFAF9] text-[10.5px] font-medium text-ink-faint">
          <span className="py-[8px] text-center">#</span>
          <span className="py-[8px] pl-[8px]">Line</span>
          <span className="border-l border-black/[0.06] py-[8px] pl-[8px]">Wrong</span>
        </div>
        <div className="flex items-center gap-[6px] border-b border-black/[0.06] px-[10px] py-[7px]">
          <ChevronDown className="size-[11px] text-ink-faint" />
          <span className="flex items-center gap-[4px] rounded-[6px] bg-[#FFF1E3] px-[6px] py-[2px] text-[10px] font-semibold text-[#B85500]">
            <Users className="size-[11px]" />
            Sample class
          </span>
          <span className="text-[10px] text-ink-faint">25 students · Sum from 1 to n</span>
        </div>
        {SUM_TO_N.map((line, i) => {
          const heat = heatFill(line.wrong);
          return (
            <div
              key={line.code}
              className="grid h-[36px] grid-cols-[30px_1fr_92px] items-center border-b border-black/[0.05] text-[10.5px]"
            >
              <span className="text-center text-ink-faint">{i + 1}</span>
              <span className="flex h-full items-center pl-[8px]" style={{ background: heat.background }}>
                <code className="font-mono text-[10px] whitespace-pre text-ink">{line.code}</code>
              </span>
              <span className="flex h-full items-center gap-[6px] border-l border-black/[0.06] pl-[8px] tabular-nums">
                <span className="w-[24px] font-medium text-ink">{percent(line.wrong)}%</span>
                <span className="h-[4px] w-[30px] overflow-hidden rounded-full bg-black/[0.06]">
                  <span
                    className="block h-full rounded-full"
                    style={{ width: `${percent(line.wrong)}%`, background: heat.solid }}
                  />
                </span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
