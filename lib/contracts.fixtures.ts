import type {
  ClassesData,
  EvaluationData,
  ExplanationData,
  HeatmapData,
  Recommendation,
  StudentRef,
  StudentSessionData,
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

const RANGE_STUDENTS = [
  s(0, "Ana M."), s(1, "Pol R."), s(2, "Laia G."), s(3, "Marc S."), s(4, "Júlia F."), s(5, "Arnau P."),
  s(6, "Martina C."), s(7, "Biel T."), s(8, "Nerea L."), s(9, "Oriol V."), s(10, "Carla B."), s(11, "Hugo D."),
];
const ACC_STUDENTS = [s(11, "Hugo D."), s(12, "Emma N."), s(13, "Jan E."), s(14, "Lucía O."), s(15, "Àlex H."), s(16, "Sara I.")];

export const classesFixture: ClassesData = [
  {
    id: "sample-class",
    name: "Demo class · 1st Bachillerato",
    joinCode: "DEMO01",
    studentCount: 25,
    activeSession: { id: "sample-session", topicId: "loops", createdAt: "2026-11-28T15:35:00.000Z" },
  },
];

export const heatmapFixture: HeatmapData = {
  session: {
    id: "sample-session",
    status: "active",
    createdAt: "2026-11-28T15:35:00.000Z",
    topic: { id: "loops", name: "Loops", position: 3 },
    class: { id: "sample-class", name: "Demo class · 1st Bachillerato", joinCode: "DEMO01" },
    problems: [],
  },
  activeStudents: 25,
  problems: [
    {
      id: "loops-sum-to-n",
      type: "blocks",
      title: "Sum from 1 to n",
      position: 1,
      reason: "(sample) Covers where range stops and where the accumulator starts.",
      attempted: 25,
      solved: 5,
      lines: [
        { index: 0, text: "n = 5", correct: 25, wrong: 0, missing: 0, partial: 0, struggling: [] },
        { index: 1, text: "total = 0", correct: 19, wrong: 6, missing: 0, partial: 0, struggling: ACC_STUDENTS },
        { index: 2, text: "for i in range(1, n + 1):", correct: 13, wrong: 12, missing: 0, partial: 0, struggling: RANGE_STUDENTS },
        { index: 3, text: "    total = total + i", correct: 22, wrong: 0, missing: 3, partial: 0, struggling: [] },
        { index: 4, text: "print(total)", correct: 22, wrong: 0, missing: 3, partial: 0, struggling: [] },
      ],
    },
    {
      id: "loops-multiplication-table",
      type: "blocks",
      title: "Multiplication table",
      position: 2,
      reason: "(sample) Short follow-up on range end values.",
      attempted: 13,
      solved: 5,
      lines: [
        { index: 0, text: "n = 7", correct: 13, wrong: 0, missing: 0, partial: 0, struggling: [] },
        { index: 1, text: "for i in range(1, 11):", correct: 5, wrong: 8, missing: 0, partial: 0, struggling: RANGE_STUDENTS.slice(0, 8) },
        { index: 2, text: "    print(n * i)", correct: 13, wrong: 0, missing: 0, partial: 0, struggling: [] },
      ],
    },
  ],
  misconceptions: [
    {
      code: "range_end_inclusive",
      concept: "range",
      description: "Thinks range includes its end value: that range(1, 5) reaches 5.",
      students: RANGE_STUDENTS.map((st, i) => ({ ...st, confidence: 0.84, seenBefore: i < 2 })),
    },
    {
      code: "accumulator_reset_in_loop",
      concept: "accumulator",
      description: "Puts total = 0 inside the loop, so it restarts on every iteration.",
      students: ACC_STUDENTS.map((st) => ({ ...st, confidence: 0.82, seenBefore: false })),
    },
  ],
  stuck: [8, 9, 10].map((i) => ({ ...RANGE_STUDENTS[i], problemId: "loops-sum-to-n", wrongStreak: 3, hintsShown: 2 })),
  ahead: [s(17, "Pau J."), s(18, "Noa K."), s(19, "Eric A."), s(20, "Mia Q."), s(21, "Adrià U.")].map((st) => ({ ...st, solvedCount: 4 })),
  generatedAt: "2026-11-28T16:00:00.000Z",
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
        position: 1,
        variables: ["n", "total", "i"],
        progress: { solved: false, wrongStreak: 1, hintsShown: 0 },
      },
      {
        id: "loops-explain-accumulator",
        type: "explain",
        title: "Adding with range(n)",
        statement: "Read the code and explain in your own words what each line does.",
        difficulty: 1,
        position: 4,
        codeLines: ["n = 4", "total = 0", "for i in range(n):", "    total = total + i", "print(total)"],
        progress: { solved: false, wrongStreak: 0, hintsShown: 0 },
      },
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
