/**
 * Synthetic data shared by the landing's product fragments.
 *
 * Everything here is SAMPLE data, labelled "Sample class" wherever it is
 * shown. The problem is real: `loops-sum-to-n` from supabase/bank/loops.json
 * (same solution lines, same target misconceptions). The counts are invented
 * for a 25-student class and are not results from real students.
 */

export const SAMPLE_CLASS_SIZE = 25;

export type HeatLine = {
  /** Solution line, exactly as in the bank. */
  code: string;
  /** Students (out of SAMPLE_CLASS_SIZE) who got this line wrong. */
  wrong: number;
  /** What the wrong answers had in common (sample wording). */
  note: string;
};

/** Solution lines of "Sum from 1 to n" with sample results. */
export const SUM_TO_N: HeatLine[] = [
  { code: "n = 5", wrong: 1, note: "Almost everyone set n on the first try." },
  { code: "total = 0", wrong: 7, note: "Put total = 0 inside the loop, so it resets on every lap." },
  { code: "for i in range(1, n + 1):", wrong: 12, note: "Wrote range(1, n), which stops before n." },
  { code: "    total = total + i", wrong: 4, note: "Replaced total with i instead of adding to it." },
  { code: "print(total)", wrong: 2, note: "Printed inside the loop, once per lap." },
];

const WRONG = "#FF5A1E"; // heat-wrong
const RIGHT = "#12A957"; // heat-right

/**
 * Heatmap fill for a line: tomato when the class gets it wrong, green when it
 * gets it right. Intensity is how many students, mixed with white from 8 %
 * (few) to 70 % (almost all), as DESIGN.md describes. Lines above a 20 %
 * error rate read as "wrong".
 */
export function heatFill(wrong: number, total = SAMPLE_CLASS_SIZE) {
  const share = wrong / total;
  const isWrong = share >= 0.2;
  const t = isWrong ? Math.min(1, (share - 0.2) / 0.4) : Math.min(1, (0.2 - share) / 0.2);
  const pct = Math.round(8 + t * 62);
  return {
    isWrong,
    background: `color-mix(in oklab, ${isWrong ? WRONG : RIGHT} ${pct}%, white)`,
    solid: isWrong ? WRONG : RIGHT,
  };
}

export function percent(wrong: number, total = SAMPLE_CLASS_SIZE) {
  return Math.round((wrong / total) * 100);
}

/**
 * Which sample students (0 … SAMPLE_CLASS_SIZE - 1) got each line wrong, so
 * the seat map can show them. Deterministic (seeded shuffle per line), sized
 * to `wrong`; as synthetic as the counts.
 */
export const WRONG_STUDENTS: number[][] = SUM_TO_N.map((line, lineIndex) => {
  let a = (lineIndex + 1) * 2654435761;
  const rand = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const seats = Array.from({ length: SAMPLE_CLASS_SIZE }, (_, i) => i);
  for (let i = seats.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [seats[i], seats[j]] = [seats[j]!, seats[i]!];
  }
  return seats.slice(0, line.wrong).sort((x, y) => x - y);
});
