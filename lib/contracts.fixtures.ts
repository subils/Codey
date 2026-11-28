import {
  deriveStudentState,
  type ClassesData,
  type ClassHint,
  type ClassHintDraftData,
  type ClassStudent,
  type EvaluationData,
  type ExplanationData,
  type HeatmapData,
  type HeatmapLine,
  type HeatmapProblem,
  type HeatStatus,
  type Recommendation,
  type SessionProblem,
  type StudentProblemProgress,
  type StudentRef,
  type StudentSessionData,
  type TopicsData,
} from "@/lib/contracts";

/*
 * DEV FIXTURES — sample API payloads typed with lib/contracts.ts so the UI
 * can be built before the routes exist. Shaped like the DEMO01 seed.
 *
 * Use them only while developing (e.g. behind `process.env.NODE_ENV ===
 * "development"` or in Storybook-like pages). NEVER render them in
 * production as if they were real data or real AI output: the project forbids
 * fake AI (AGENTS.md, rule 7). Texts that would come from the AI say
 * "(sample)" so they cannot be mistaken for the real thing.
 */

const s = (i: number, name: string): StudentRef => ({ id: `sample-student-${i}`, name, isSimulated: true });

const NAMES = [
  "Ana M.", "Pol R.", "Laia G.", "Marc S.", "Júlia F.", "Arnau P.", "Martina C.", "Biel T.", "Nerea L.",
  "Oriol V.", "Carla B.", "Hugo D.", "Emma N.", "Jan E.", "Lucía O.", "Àlex H.", "Sara I.", "Pau J.",
  "Noa K.", "Eric A.", "Mia Q.", "Adrià U.", "Clara W.", "Joel Y.", "Ona Z.",
] as const;
const STUDENTS = NAMES.map((name, i) => s(i, name));

function range(from: number, to: number): number[] {
  return Array.from({ length: to - from }, (_, k) => from + k);
}

/** Indexes of the students with each pattern of the DEMO01 seed. */
const RANGE = range(0, 12); // 12 students stop range one value too early
const ACCUMULATOR = range(11, 17); // 6 students reset the total inside the loop
const AHEAD = range(17, 22); // 5 students who solve everything quickly
const NOT_STARTED = range(22, 25); // 3 students who have not answered yet
const STUCK = [8, 9, 10]; // 3 wrong blocks in a row on "Sum from 1 to n"

export const topicsFixture: TopicsData = [
  { id: "variables", name: "Variables", position: 1 },
  { id: "conditionals", name: "Conditionals", position: 2 },
  { id: "loops", name: "Loops", position: 3 },
];

export const classesFixture: ClassesData = [
  {
    id: "sample-class",
    name: "Demo class · 1st Bachillerato",
    joinCode: "DEMO01",
    studentCount: STUDENTS.length,
    activeSession: { id: "sample-session", topicId: "loops", createdAt: "2026-11-28T15:35:00.000Z" },
  },
];

// ---------------------------------------------------------------------------
// Heatmap: each student's line statuses first; class counts are derived from
// them, so every screen of the teacher view agrees with every other one.
// ---------------------------------------------------------------------------

type ProblemSpec = SessionProblem & {
  lines: string[];
  /** Line statuses of student `i`, or null if they did not try this problem. */
  statusOf: (i: number) => HeatStatus[] | null;
  wrongStreakOf?: (i: number) => number;
};

const all = (n: number): HeatStatus[] => Array.from({ length: n }, () => "correct");
/** Copy of `lines` with the given line indexes set to `status`. */
const mark = (lines: HeatStatus[], status: HeatStatus, ...indexes: number[]): HeatStatus[] =>
  lines.map((current, k) => (indexes.includes(k) ? status : current));
const started = (i: number) => !NOT_STARTED.includes(i);

const PROBLEMS: ProblemSpec[] = [
  {
    id: "conditionals-even-odd",
    type: "blocks",
    title: "Even or odd?",
    position: 1,
    topicId: "conditionals",
    lines: ["n = 7", "if n % 2 == 0:", '    print("even")', "else:", '    print("odd")'],
    statusOf: (i) => (!started(i) ? null : [5, 14].includes(i) ? mark(all(5), "wrong", 1) : all(5)),
  },
  {
    id: "conditionals-max-two",
    type: "blocks",
    title: "The larger of two numbers",
    position: 2,
    topicId: "conditionals",
    lines: ["a = 4", "b = 9", "if a > b:", "    print(a)", "else:", "    print(b)"],
    statusOf: (i) => (!started(i) ? null : [3, 7].includes(i) ? mark(all(6), "missing", 4, 5) : all(6)),
  },
  {
    id: "loops-sum-to-n",
    type: "blocks",
    title: "Sum from 1 to n",
    position: 3,
    topicId: "loops",
    lines: ["n = 5", "total = 0", "for i in range(1, n + 1):", "    total = total + i", "print(total)"],
    statusOf: (i) => {
      if (!started(i)) return null;
      let lines = all(5);
      if (RANGE.includes(i)) lines = mark(lines, "wrong", 2);
      if (ACCUMULATOR.includes(i)) lines = mark(lines, "wrong", 1);
      if ([0, 4, 6].includes(i)) lines = mark(lines, "missing", 3, 4);
      return lines;
    },
    wrongStreakOf: (i) => (STUCK.includes(i) ? 3 : RANGE.includes(i) ? 1 : 0),
  },
  {
    id: "loops-multiplication-table",
    type: "blocks",
    title: "Multiplication table",
    position: 4,
    topicId: "loops",
    lines: ["n = 7", "for i in range(1, 11):", "    print(n * i)"],
    statusOf: (i) => (!(i < 8 || AHEAD.includes(i)) ? null : i < 5 ? mark(all(3), "wrong", 1) : all(3)),
  },
  {
    id: "loops-explain-accumulator",
    type: "explain",
    title: "Adding up with range(n)",
    position: 5,
    topicId: "loops",
    lines: ["n = 4", "total = 0", "for i in range(n):", "    total = total + i", "print(total)"],
    statusOf: (i) => (!AHEAD.includes(i) ? null : i < 19 ? mark(all(5), "partial", 2) : all(5)),
  },
];

function progressOf(spec: ProblemSpec, i: number): StudentProblemProgress {
  const statuses = spec.statusOf(i);
  const solved = statuses !== null && statuses.every((status) => status === "correct");
  return {
    problemId: spec.id,
    attempted: statuses !== null,
    solved,
    wrongStreak: solved ? 0 : (spec.wrongStreakOf?.(i) ?? 0),
    hintsShown: STUCK.includes(i) && spec.id === "loops-sum-to-n" ? 1 : 0,
    lines: statuses ?? spec.lines.map(() => null),
  };
}

const progressByStudent = STUDENTS.map((_, i) => PROBLEMS.map((spec) => progressOf(spec, i)));

const classStudents: ClassStudent[] = STUDENTS.map((student, i) => ({
  ...student,
  state: deriveStudentState(progressByStudent[i]),
  problems: progressByStudent[i],
})).sort((a, b) => a.name.localeCompare(b.name));

function heatmapProblem(spec: ProblemSpec, index: number): HeatmapProblem {
  const tried = STUDENTS.map((student, i) => ({ student, p: progressByStudent[i][index] })).filter(
    ({ p }) => p.attempted,
  );
  const lines: HeatmapLine[] = spec.lines.map((text, line) => {
    const count = (status: HeatStatus) => tried.filter(({ p }) => p.lines[line] === status).length;
    return {
      index: line,
      text,
      correct: count("correct"),
      wrong: count("wrong"),
      missing: count("missing"),
      partial: count("partial"),
      struggling: tried
        .filter(({ p }) => p.lines[line] === "wrong" || p.lines[line] === "partial")
        .map(({ student }) => student),
    };
  });
  return {
    id: spec.id,
    type: spec.type,
    title: spec.title,
    position: spec.position,
    topicId: spec.topicId,
    lines,
    attempted: tried.length,
    solved: tried.filter(({ p }) => p.solved).length,
  };
}

const sessionProblems: SessionProblem[] = PROBLEMS.map(({ id, type, title, position, topicId }) => ({
  id,
  type,
  title,
  position,
  topicId,
}));

const classHintsFixture: ClassHint[] = [
  {
    id: "sample-class-hint-1",
    problemId: "loops-sum-to-n",
    studentId: null,
    text: "(sample) Before you run it, say out loud the last number your loop visits. Is it the one you want?",
    source: "ai",
    createdAt: "2026-11-28T15:52:00.000Z",
  },
];

export const heatmapFixture: HeatmapData = {
  session: {
    id: "sample-session",
    status: "active",
    createdAt: "2026-11-28T15:35:00.000Z",
    topic: { id: "loops", name: "Loops", position: 3 },
    class: { id: "sample-class", name: "Demo class · 1st Bachillerato", joinCode: "DEMO01" },
    problems: sessionProblems,
  },
  activeStudents: classStudents.filter((st) => st.state !== "not_started").length,
  problems: PROBLEMS.map(heatmapProblem),
  misconceptions: [
    {
      code: "range_end_inclusive",
      concept: "range",
      description: "Thinks range includes its end value: that range(1, 5) reaches 5.",
      students: RANGE.map((i, k) => ({ ...STUDENTS[i], confidence: 0.84, seenBefore: k < 2 })),
    },
    {
      code: "accumulator_reset_in_loop",
      concept: "accumulator",
      description: "Puts total = 0 inside the loop, so it restarts on every iteration.",
      students: ACCUMULATOR.map((i) => ({ ...STUDENTS[i], confidence: 0.82, seenBefore: false })),
    },
  ],
  stuck: STUCK.map((i) => ({ ...STUDENTS[i], problemId: "loops-sum-to-n", wrongStreak: 3, hintsShown: 1 })),
  ahead: AHEAD.map((i) => ({ ...STUDENTS[i], solvedCount: PROBLEMS.length })),
  students: classStudents,
  classHints: classHintsFixture,
  announcements: [],
  generatedAt: "2026-11-28T16:00:00.000Z",
};

export const classHintDraftFixture: ClassHintDraftData = {
  problemId: "loops-sum-to-n",
  text: "(sample) Many of you stop one number too early. Write down every value your loop variable takes when n = 5.",
};

export const recommendationFixture: Recommendation = {
  id: "sample-recommendation",
  sessionId: "sample-session",
  createdAt: "2026-11-28T16:01:00.000Z",
  chosenTopicId: null,
  payload: {
    summary: "(sample) Half the class stops range one value too early; a smaller group restarts the total inside the loop.",
    reinforce: [
      { misconceptionCode: "range_end_inclusive", studentCount: 12, why: "(sample) 12 of 25 wrote range(1, n) in two different problems." },
      { misconceptionCode: "accumulator_reset_in_loop", studentCount: 6, why: "(sample) 6 students put total = 0 inside the loop." },
    ],
    exercises: [{ problemId: "loops-explain-accumulator", why: "(sample) Reading range(n) line by line makes the end value explicit." }],
    nextTopics: [
      { topicId: "loops", why: "(sample) Stay on loops one more class to fix range end values." },
      { topicId: "conditionals", why: "(sample) Move on and revisit range inside if exercises." },
    ],
  },
  exerciseInfo: {
    "loops-explain-accumulator": { title: "Adding up with range(n)", type: "explain", topicId: "loops" },
  },
};

export const studentSessionFixture: StudentSessionData = {
  student: { id: "sample-student-0", name: "Ana M." },
  class: { name: "Demo class · 1st Bachillerato" },
  session: {
    id: "sample-session",
    topic: { id: "loops", name: "Loops", position: 3 },
    problems: [
      {
        id: "loops-sum-to-n",
        type: "blocks",
        title: "Sum from 1 to n",
        statement: "Given n = 5, add up every number from 1 to n (1 + 2 + 3 + 4 + 5) and print the result.",
        difficulty: 1,
        position: 3,
        variables: ["n", "total", "i"],
        progress: { solved: false, wrongStreak: 1, hintsShown: 0 },
        classHints: [
          { text: classHintsFixture[0].text, createdAt: classHintsFixture[0].createdAt, personal: false },
          {
            text: "(sample) Nice start! Check where your total begins: is it inside or outside the loop?",
            createdAt: "2026-11-28T15:55:00.000Z",
            personal: true,
          },
        ],
        hints: [
          {
            text: "(sample) Count which numbers the loop visits when n = 5. Does it ever reach 5?",
            createdAt: "2026-11-28T15:50:00.000Z",
          },
        ],
      },
      {
        id: "loops-explain-accumulator",
        type: "explain",
        title: "Adding up with range(n)",
        statement: "Read the code and explain in your own words what each line does.",
        difficulty: 1,
        position: 5,
        codeLines: ["n = 4", "total = 0", "for i in range(n):", "    total = total + i", "print(total)"],
        progress: { solved: false, wrongStreak: 0, hintsShown: 0 },
        classHints: [],
        hints: [],
      },
    ],
    announcements: [
      { id: "sample-announcement-1", text: "(sample) Class ends in 5 minutes. Save what you have!", createdAt: "2026-11-28T16:05:00.000Z" },
    ],
  },
};

export const evaluationFixture: EvaluationData = {
  blocks: [
    { blockId: "b1", status: "ok" },
    { blockId: "b2", status: "ok" },
    { blockId: "b3", status: "incorrect" },
  ],
  solved: false,
  wrongStreak: 3,
  hint: "(sample) Count which numbers the loop visits when n = 5. Does it ever reach 5?",
};

/** Feedback for the "Adding with range(n)" explain problem (5 lines). Never the reference explanation. */
export const explanationFixture: ExplanationData = {
  lines: [
    { index: 0, rating: "correct", feedback: "(sample) Yes: n starts with the value 4." },
    { index: 1, rating: "correct", feedback: "(sample) Right, the total starts empty, at 0." },
    { index: 2, rating: "partial", feedback: "(sample) Close. Which values does i take when n = 4? Write them out." },
    { index: 3, rating: "wrong", feedback: "(sample) Look at what is added to total on each pass: is it 1 every time?" },
    { index: 4, rating: "correct", feedback: "(sample) Yes, it shows the final total once the loop ends." },
  ],
  solved: false,
};
