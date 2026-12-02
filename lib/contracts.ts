import { z } from "zod";

import type { BlockStatus } from "@/lib/ai/blocks-evaluation";
import type { Avatar } from "@/lib/avatar";
import { TOPIC_IDS, TopicId } from "@/lib/bank/schema";

/*
 * API contracts: the single source of truth for every route of docs/PLAN.md
 * (phase 3). Each endpoint has
 *   - a Zod schema for its input (routes validate with `.safeParse`), and
 *   - a TypeScript type for its `data` (wrapped in ApiResponse<T> from
 *     lib/api-response.ts: { success, data, error }).
 * Front-end and back-end import from here, so a change breaks the build on
 * both sides instead of at runtime.
 *
 * Rules carried by these types:
 * - Student responses NEVER contain solution_lines, reference_explanations,
 *   AI reasoning or misconception codes. Those types only exist on the
 *   teacher side.
 * - Everything shown on the page is English; ids and enums are code.
 * - Client-safe: only zod and type imports. Never import runtime values from
 *   lib/ai/* here (they pull node:crypto into the browser bundle).
 */

export { TOPIC_IDS, TopicId };
export type { Avatar, BlockStatus };

// ---------------------------------------------------------------------------
// Shared primitives
// ---------------------------------------------------------------------------

export const Uuid = z.uuid();
export const ProblemId = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Invalid problem id.");
export const JoinCode = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9]{6}$/, "The class code has 6 letters or digits.");
export const StudentName = z
  .string()
  .trim()
  .min(1, "Type your name.")
  .max(40, "Use 40 characters or fewer.");

export const PROBLEM_TYPES = ["blocks", "explain"] as const;
export type ProblemType = (typeof PROBLEM_TYPES)[number];

export const SESSION_STATUSES = ["active", "closed"] as const;
export type SessionStatus = (typeof SESSION_STATUSES)[number];

/** Line status in the heatmap (blocks use the first three, explain adds partial). */
export const HEAT_STATUSES = ["correct", "wrong", "missing", "partial"] as const;
export type HeatStatus = (typeof HEAT_STATUSES)[number];

export const EXPLANATION_RATINGS = ["correct", "partial", "wrong"] as const;
export type ExplanationRating = (typeof EXPLANATION_RATINGS)[number];

/** Wrong blocks in a row that trigger a hint (docs/PLAN.md, X = 3). */
export const HINT_STREAK_THRESHOLD = 3;

/** Polling interval of the teacher dashboard. */
export const DASHBOARD_POLL_MS = 3000;

export type Topic = { id: TopicId; name: string; position: number };
export type StudentRef = { id: string; name: string; isSimulated: boolean };

/**
 * State of a student in the active session, shown with the status characters
 * of DESIGN.md. Derived with `deriveStudentState` (below) so the heatmap route
 * and the screens always agree.
 */
export const STUDENT_STATES = ["not_started", "working", "stuck", "ahead", "solved"] as const;
export type StudentState = (typeof STUDENT_STATES)[number];

/** Who wrote a class-wide hint: an AI draft the teacher approved, or the teacher. */
export const CLASS_HINT_SOURCES = ["ai", "teacher"] as const;
export type ClassHintSource = (typeof CLASS_HINT_SOURCES)[number];

/** Longest class-wide hint, in characters. */
export const CLASS_HINT_MAX_LENGTH = 400;

/** Max length of a teacher announcement (same as the check in migration 0005). */
export const ANNOUNCEMENT_MAX_LENGTH = 160;

// ---------------------------------------------------------------------------
// Routes (paths in one place, so links and fetches never drift)
// ---------------------------------------------------------------------------

export const API = {
  teacherLogin: "/api/teacher/login",
  teacherClassLogin: "/api/teacher/class-login",
  classes: "/api/classes",
  classStudents: (classId: string) => `/api/classes/${classId}/students`,
  topics: "/api/topics",
  sessions: "/api/sessions",
  heatmap: (sessionId: string) => `/api/sessions/${sessionId}/heatmap`,
  recommendations: (sessionId: string) => `/api/sessions/${sessionId}/recommendations`,
  closeSession: (sessionId: string) => `/api/sessions/${sessionId}/close`,
  sessionTopic: (sessionId: string) => `/api/sessions/${sessionId}/topic`,
  classHints: (sessionId: string) => `/api/sessions/${sessionId}/class-hints`,
  classHintDraft: (sessionId: string) => `/api/sessions/${sessionId}/class-hints/draft`,
  announcements: (sessionId: string) => `/api/sessions/${sessionId}/announcements`,
  recommendation: (recommendationId: string) => `/api/recommendations/${recommendationId}`,
  wrapped: (sessionId: string) => `/api/sessions/${sessionId}/wrapped`,
  wrappedStep: (sessionId: string) => `/api/sessions/${sessionId}/wrapped/step`,
  join: "/api/join",
  studentSession: "/api/student/session",
  evaluations: "/api/evaluations",
  explanations: "/api/explanations",
} as const;

// ===========================================================================
// TEACHER (teacher cookie required, 401 otherwise — except the two logins
// and creating a class)
// ===========================================================================

// POST /api/teacher/login ----------------------------------------------------
export const TeacherLoginInput = z.object({
  pin: z.string().trim().min(4, "The PIN has at least 4 digits.").max(12),
});
export type TeacherLoginInput = z.infer<typeof TeacherLoginInput>;
export type TeacherLoginData = { authenticated: true };

// POST /api/teacher/class-login ----------------------------------------------
// A teacher without the global PIN gets back into ONE class with its join
// code and its teacher key (given when the class was created). The class is
// added to this browser's teacher cookie. See lib/teacher/access.ts.
export const TeacherClassLoginInput = z.object({
  joinCode: JoinCode,
  key: z
    .string()
    .trim()
    .transform((value) => value.toUpperCase().replace(/[\s-]/g, ""))
    .pipe(z.string().regex(/^[A-Z0-9]{8}$/, "The teacher key has 8 letters or digits.")),
});
export type TeacherClassLoginInput = z.input<typeof TeacherClassLoginInput>;
export type TeacherClassLoginData = { classId: string };

// GET /api/classes ------------------------------------------------------------
// Not listed in docs/PLAN.md phase 3, but the teacher screen needs it to pick
// a class and to reopen a session that is already active (e.g. DEMO01).
// Only the classes this teacher can open: all with the admin PIN, otherwise
// the ones created or unlocked with their key on this browser.
export type ClassSummary = {
  id: string;
  name: string;
  joinCode: string;
  /** The class's teacher key (`XXXX-XXXX`): with the join code, opens it from any device. */
  teacherKey: string;
  studentCount: number;
  activeSession: { id: string; topicId: TopicId; createdAt: string } | null;
  /**
   * The latest closed session of the class that has a Wrapped, closed in the
   * last 24 hours, so the teacher can reopen it after leaving it.
   */
  lastWrapped: { sessionId: string; closedAt: string } | null;
};
export type ClassesData = ClassSummary[];

// GET /api/classes/[id]/students ------------------------------------------------
// The class's students, newest first. The dashboard shows them as a waiting
// room while no session is active (the heatmap only exists with a session).
export type ClassStudentsData = StudentRef[];

// POST /api/classes -----------------------------------------------------------
// Open to anyone (no PIN): whoever creates a class becomes its teacher on this
// browser and gets its teacher key. Rate-limited per client.
export const CreateClassInput = z.object({
  name: z.string().trim().min(1, "Give the class a name.").max(80),
});
export type CreateClassInput = z.infer<typeof CreateClassInput>;
export type CreateClassData = ClassSummary;

// GET /api/topics -------------------------------------------------------------
export type TopicsData = Topic[];

// POST /api/sessions ------------------------------------------------------------
// Creates the session and the AI picks 3–5 problems of the topic from the bank.
export const CreateSessionInput = z.object({
  classId: Uuid,
  topicId: TopicId,
});
export type CreateSessionInput = z.infer<typeof CreateSessionInput>;

/**
 * A problem of the session. A session can hold problems of several topics:
 * changing topic appends new problems instead of closing the session.
 * (The AI's reason for each pick stays in `session_problems.reason` but is
 * no longer exposed: decision of 28/11/2026.)
 */
export type SessionProblem = {
  id: string;
  type: ProblemType;
  title: string;
  /** Order in the session (1, 2, 3…); new topics continue after the last one. */
  position: number;
  topicId: TopicId;
};

export type SessionSummary = {
  id: string;
  status: SessionStatus;
  createdAt: string;
  topic: Topic;
  class: { id: string; name: string; joinCode: string };
  problems: SessionProblem[];
};
export type CreateSessionData = SessionSummary;

// GET /api/sessions/[id]/heatmap ----------------------------------------------------
// Polled every 3 s. No AI, only queries.
export type HeatmapLine = {
  index: number;
  /** Solution line (blocks) or code line (explain). Teacher-only. */
  text: string;
  correct: number;
  wrong: number;
  missing: number;
  partial: number;
  /** Students whose latest status on this line is wrong or partial. */
  struggling: StudentRef[];
};

export type HeatmapProblem = SessionProblem & {
  lines: HeatmapLine[];
  /** Students with at least one evaluation on this problem. */
  attempted: number;
  solved: number;
};

export type MisconceptionInClass = {
  code: string;
  concept: string;
  description: string;
  students: (StudentRef & {
    confidence: number;
    /** Already in the student's memory before this session. */
    seenBefore: boolean;
  })[];
};

export type StuckStudent = StudentRef & {
  problemId: string;
  wrongStreak: number;
  hintsShown: number;
};

export type AheadStudent = StudentRef & {
  solvedCount: number;
};

/** One student on one problem of the session. */
export type StudentProblemProgress = {
  problemId: string;
  /** At least one evaluation on this problem in this session. */
  attempted: boolean;
  solved: boolean;
  wrongStreak: number;
  hintsShown: number;
  /**
   * Latest status per line, indexed like `HeatmapProblem.lines`
   * (same length). null = no status yet for that line.
   */
  lines: (HeatStatus | null)[];
};

/** A student of the class with their progress in the active session. */
export type ClassStudent = StudentRef & {
  state: StudentState;
  /** One entry per session problem, in session order. */
  problems: StudentProblemProgress[];
};

/**
 * A hint the teacher sent on one problem: to the whole class (`studentId`
 * null) or to one student (a personal message, `studentId` set).
 */
export type ClassHint = {
  id: string;
  problemId: string;
  /** null = the whole class; otherwise only that student sees it. */
  studentId: string | null;
  text: string;
  source: ClassHintSource;
  createdAt: string;
};

/** A message from the teacher to everyone in the session, about no problem in particular. */
export type Announcement = { id: string; text: string; createdAt: string };

export type HeatmapData = {
  session: SessionSummary;
  /** Students of the class who have answered something in this session. */
  activeStudents: number;
  problems: HeatmapProblem[];
  /** Sorted by number of students, most common first. */
  misconceptions: MisconceptionInClass[];
  stuck: StuckStudent[];
  ahead: AheadStudent[];
  /**
   * EVERY student of the class (also those who have not started), with
   * their state from `deriveStudentState`. Sorted by name.
   */
  students: ClassStudent[];
  /** Hints the teacher sent in this session (class-wide and personal), newest first. */
  classHints: ClassHint[];
  /** Announcements the teacher made to the whole class in this session, newest first. */
  announcements: Announcement[];
  /** Server time of the snapshot (ISO). */
  generatedAt: string;
};

// POST /api/sessions/[id]/topic ------------------------------------------------------
// Changes the topic of the ACTIVE session without closing it:
//   1. same topic as now → nothing changes;
//   2. topic already has problems in the session → only sessions.topic_id, no AI;
//   3. new topic → selectProblems() over the topic's bank problems not in the
//      session yet, rows appended after the last position, then topic_id.
//      If the AI fails, nothing changes.
export const ChangeTopicInput = z.object({ topicId: TopicId });
export type ChangeTopicInput = z.infer<typeof ChangeTopicInput>;
export type ChangeTopicData = SessionSummary;

// POST /api/sessions/[id]/class-hints/draft --------------------------------------------
// The AI drafts a hint from the lines the class fails most on this problem and
// its misconceptions; with `studentId`, a personal hint from that student's
// own lines. NOT stored and NOT sent: the teacher edits it and sends it with
// POST /class-hints. Passes the anti-solution guard.
export const ClassHintDraftInput = z.object({ problemId: ProblemId, studentId: Uuid.optional() });
export type ClassHintDraftInput = z.infer<typeof ClassHintDraftInput>;
export type ClassHintDraftData = { problemId: string; text: string };

// POST /api/sessions/[id]/class-hints --------------------------------------------------
// Sends a hint to every student of the session, or with `studentId` to that
// student only. Rejected (400, clear message) if it contains a line of the
// solution.
export const SendClassHintInput = z.object({
  problemId: ProblemId,
  studentId: Uuid.optional(),
  text: z
    .string()
    .trim()
    .min(1, "Write the hint before sending it.")
    .max(CLASS_HINT_MAX_LENGTH, `Keep the hint under ${CLASS_HINT_MAX_LENGTH} characters.`),
  source: z.enum(CLASS_HINT_SOURCES),
});
export type SendClassHintInput = z.infer<typeof SendClassHintInput>;
export type SendClassHintData = ClassHint;

// POST /api/sessions/[id]/announcements ---------------------------------------------
// A message to every student of the ACTIVE session, wherever they are in the
// worksheet ("Class ends in 5 minutes"). Not tied to a problem; no AI.
export const SendAnnouncementInput = z.object({
  text: z
    .string()
    .trim()
    .min(1, "Write the message before sending it.")
    .max(ANNOUNCEMENT_MAX_LENGTH, `Keep it under ${ANNOUNCEMENT_MAX_LENGTH} characters.`),
});
export type SendAnnouncementInput = z.infer<typeof SendAnnouncementInput>;
export type SendAnnouncementData = Announcement;

// POST /api/sessions/[id]/recommendations ------------------------------------------
// The AI proposes; the teacher decides. Also the Structured Outputs schema of
// the recommendation call, so the AI output and the API payload are one type.
export const RecommendationPayload = z.object({
  /** One or two sentences that read the class for the teacher. */
  summary: z.string(),
  reinforce: z
    .array(
      z.object({
        misconceptionCode: z.string(),
        studentCount: z.number(),
        why: z.string(),
      }),
    )
    .max(3),
  exercises: z
    .array(
      z.object({
        problemId: z.string(),
        why: z.string(),
      }),
    )
    .max(4),
  nextTopics: z
    .array(
      z.object({
        topicId: z.enum(TOPIC_IDS),
        why: z.string(),
      }),
    )
    .min(1)
    .max(3),
});
export type RecommendationPayload = z.infer<typeof RecommendationPayload>;

export type Recommendation = {
  id: string;
  sessionId: string;
  createdAt: string;
  payload: RecommendationPayload;
  chosenTopicId: TopicId | null;
  /**
   * Title, type and topic of every problem in `payload.exercises`, from the
   * bank (added by the server, never by the AI), so the screen can name
   * exercises that are not in the session.
   */
  exerciseInfo: Record<string, { title: string; type: ProblemType; topicId: TopicId }>;
};
export type CreateRecommendationData = Recommendation;

// PATCH /api/recommendations/[id] ---------------------------------------------------
export const ChooseTopicInput = z.object({ chosenTopicId: TopicId });
export type ChooseTopicInput = z.infer<typeof ChooseTopicInput>;
export type ChooseTopicData = Recommendation;

// POST /api/sessions/[id]/close -----------------------------------------------------
export type CloseSessionData = { id: string; status: "closed" };

// ===========================================================================
// STUDENT (student cookie required, 401 otherwise — except join)
// ===========================================================================

// POST /api/join ---------------------------------------------------------------------
// Same name in the same class = same student (memory between sessions).
export const JoinInput = z.object({
  joinCode: JoinCode,
  name: StudentName,
});
export type JoinInput = z.infer<typeof JoinInput>;
export type JoinData = {
  student: { id: string; name: string };
  class: { name: string };
  /** True when this name already existed in the class. */
  returning: boolean;
};

// GET /api/student/session -----------------------------------------------------------
// NEVER includes solution_lines or reference_explanations.
type StudentProblemBase = {
  id: string;
  title: string;
  statement: string;
  difficulty: number;
  position: number;
  progress: { solved: boolean; wrongStreak: number; hintsShown: number };
  /**
   * Hints the teacher sent on this problem, oldest first: to the whole class,
   * or to this student only (`personal: true`).
   */
  classHints: { text: string; createdAt: string; personal: boolean }[];
  /** Codey's own hints for this student on this problem (after 3 blocks in a row), oldest first. */
  hints: { text: string; createdAt: string }[];
};

export type StudentBlocksProblem = StudentProblemBase & {
  type: "blocks";
  /**
   * Variable names fixed by the problem (docs/PLAN.md): the Blockly palette
   * creates them in advance. Only names, never the solution.
   */
  variables: string[];
};

export type StudentExplainProblem = StudentProblemBase & {
  type: "explain";
  /** The algorithm to explain, one line per entry. */
  codeLines: string[];
};

export type StudentProblem = StudentBlocksProblem | StudentExplainProblem;

export type StudentSessionData = {
  student: { id: string; name: string };
  class: { name: string };
  /**
   * null while the teacher has not started a session. `announcements`: the
   * teacher's messages to the whole class in this session, newest first.
   */
  session: { id: string; topic: Topic; problems: StudentProblem[]; announcements: Announcement[] } | null;
  /**
   * Only while `session` is null: the Wrapped of the session the teacher just
   * closed, while it is being shown. The student follows `step` (the card on
   * the teacher's screen; -1 = the teacher is still previewing it) and
   * reloads the Wrapped when `revision` changes (names hidden, blooper
   * changed). null when there is none or the teacher finished it.
   */
  wrapped: WrappedPointer | null;
};

// POST /api/evaluations ----------------------------------------------------------------
const StudentLineInput = z.object({
  text: z
    .string()
    .max(200)
    .refine((t) => !/[\r\n]/.test(t), "One line per entry."),
  blockId: z.string().min(1).max(64).nullable(),
});

export const EvaluationInput = z.object({
  problemId: ProblemId,
  kind: z.literal("blocks"),
  /** The whole program as generated by Blockly. */
  code: z.string().max(8000),
  lines: z.array(StudentLineInput).max(80),
  /** Block that triggered this evaluation (for the wrong-block streak). */
  addedBlockId: z.string().min(1).max(64).nullable(),
});
export type EvaluationInput = z.infer<typeof EvaluationInput>;

/** Same values as lib/ai/blocks-evaluation (checked at compile time below). */
export const BLOCK_STATUSES = ["ok", "incorrect", "unnecessary"] as const satisfies readonly BlockStatus[];
type _BlockStatusesCoverAll = Exclude<BlockStatus, (typeof BLOCK_STATUSES)[number]> extends never ? true : never;
const _blockStatusesCheck: _BlockStatusesCoverAll = true;
void _blockStatusesCheck;

export type EvaluationData = {
  /** One status per evaluated block (toStudentView). */
  blocks: { blockId: string; status: BlockStatus }[];
  solved: boolean;
  /** Wrong blocks in a row; a hint arrives when it reaches 3. */
  wrongStreak: number;
  /** Only when the streak reached the threshold. Never the solution. */
  hint: string | null;
};

// POST /api/explanations -----------------------------------------------------------------
export const ExplanationInput = z.object({
  problemId: ProblemId,
  explanations: z.array(z.string().trim().max(500)).min(1).max(20),
});
export type ExplanationInput = z.infer<typeof ExplanationInput>;

export type ExplanationData = {
  /** Feedback per line; it guides but never gives the reference explanation. */
  lines: { index: number; rating: ExplanationRating; feedback: string }[];
  solved: boolean;
};


// ===========================================================================
// WRAPPED: the end-of-session recap, Spotify Wrapped style (teacher + students)
// ===========================================================================
//
// When the teacher closes a session, the class sees the same full-screen
// cards at the same time: the teacher advances them, students follow with
// the polling they already have. Every number is computed deterministically
// from the session data (lib/wrapped/compute.ts); the AI only writes the
// short texts and the per-student titles (one call, cached). Rules:
//   - mistakes always belong to the class or stay anonymous; awards and
//     titles have names and are always positive;
//   - every participant appears at least once (the titles wall);
//   - never the solution (the blooper and every AI text pass the guard);
//   - the teacher previews it, can hide names and change or skip the blooper.

export const WRAPPED_CARD_KINDS = [
  "intro",
  "numbers",
  "kryptonite",
  "blooper",
  "telepathy",
  "awards",
  "titles",
  "superpower",
  "photo",
] as const;
export type WrappedCardKind = (typeof WRAPPED_CARD_KINDS)[number];

export const AWARD_KINDS = ["speedrunner", "last_second_hero", "never_gives_up", "comeback_kid", "lone_wolf"] as const;
export type AwardKind = (typeof AWARD_KINDS)[number];

/** Last step the teacher can ask for (more than the 9 cards, never fewer). */
export const WRAPPED_MAX_STEP = 20;
/** Bloopers the AI ranks; the teacher can swap between them. */
export const WRAPPED_MAX_BLOOPERS = 4;

/** A student as the Wrapped shows them. */
export type WrappedPerson = {
  /** Stable inside this Wrapped ("p1", "p2"…). Never the student id. */
  ref: string;
  /** null when the teacher hides the names. */
  name: string | null;
  /** From the name (lib/avatar.ts), so it stays the same with names hidden. */
  avatar: Avatar;
  /** This is the student looking at the screen (student viewer only). */
  you: boolean;
};

/** Texts written by Codey's templates because the AI was unavailable are flagged as such. */
type WrappedText = { generic: boolean };

export type WrappedCard =
  | { kind: "intro"; className: string; topics: TopicId[]; people: WrappedPerson[] }
  | (WrappedText & {
      kind: "numbers";
      /** From the session start to the last answer (or the close). */
      minutes: number;
      /** Evaluations of the session (each check of a program or explanation). */
      attempts: number;
      /** Different blocks placed by the whole class. */
      blocks: number;
      /** Checks that came back with something wrong. */
      notYet: number;
      /** Problems solved, summed over every student. */
      solved: number;
      /** Always 0: nobody types code in Codey. */
      linesTyped: 0;
      /** The blocks stacked like toy bricks (1 cm each), against a fixed table of heights. */
      stack: { meters: number; comparedTo: string; taller: boolean };
      quip: string;
    })
  | (WrappedText & {
      kind: "kryptonite";
      topicId: TopicId;
      /** Concept of the most common misconception ("range"). */
      concept: string;
      studentCount: number;
      participants: number;
      headline: string;
      line: string;
    })
  | (WrappedText & {
      kind: "blooper";
      topicId: TopicId;
      problemTitle: string;
      /** A wrong program with no line of the solution. Never says whose. */
      lines: string[];
      comment: string;
    })
  | (WrappedText & {
      kind: "telepathy";
      topicId: TopicId;
      problemTitle: string;
      pair: [WrappedPerson, WrappedPerson];
      /** When the second one built it (ISO). */
      at: string;
      gapSeconds: number;
      /** Other students who built the very same program. */
      others: number;
      /** Shape of the program (indent level and length of each line), never its text. */
      silhouette: { indent: number; length: number }[];
      quip: string;
    })
  | { kind: "awards"; awards: { kind: AwardKind; person: WrappedPerson; detail: string }[] }
  | (WrappedText & { kind: "titles"; entries: { person: WrappedPerson; title: string }[] })
  | (WrappedText & {
      kind: "superpower";
      topicId: TopicId;
      /** Share of the latest blocks and explained lines that were right. */
      accuracyPct: number;
      linesChecked: number;
      bestProblem: { title: string; solved: number; attempted: number } | null;
      line: string;
    })
  | { kind: "photo"; className: string; topics: TopicId[]; people: WrappedPerson[]; date: string };

export type WrappedControl = {
  /** Card on the teacher's screen; -1 = still previewing (students wait). */
  step: number;
  /** The teacher ended it: students go back to the waiting screen. */
  finished: boolean;
  hideNames: boolean;
  /** Changes with every settings change; students reload the Wrapped. */
  revision: number;
};

export type WrappedPointer = { sessionId: string; step: number; revision: number };

export type WrappedBlooperOption = { topicId: TopicId; problemTitle: string; lines: string[]; comment: string };

// GET /api/sessions/[id]/wrapped ------------------------------------------------------
// The teacher, or a student of the session's class. The first teacher call
// writes the texts with the AI (cached in session_wrapped.copy); students
// never trigger the AI: until the texts exist they get the templates.
export type WrappedData = {
  sessionId: string;
  className: string;
  closedAt: string;
  /** Every participant is a simulated student (DEMO01): the screen says so. */
  simulated: boolean;
  /** "template" when the AI was unavailable and Codey's templates wrote the texts. */
  copySource: "ai" | "template";
  control: WrappedControl;
  /** Only the cards with data, in order (a card without data is skipped). */
  cards: WrappedCard[];
  /** Teacher only (null for students): every blooper option, best first, and the chosen one. */
  backstage: { bloopers: WrappedBlooperOption[]; blooperChoice: number } | null;
};

// PATCH /api/sessions/[id]/wrapped ------------------------------------------------------
// Teacher settings: hide every name, or pick another blooper (-1 = none).
export const WrappedSettingsInput = z
  .object({
    hideNames: z.boolean().optional(),
    blooperChoice: z.number().int().min(-1).max(WRAPPED_MAX_BLOOPERS - 1).optional(),
  })
  .refine((v) => v.hideNames !== undefined || v.blooperChoice !== undefined, "Nothing to change.");
export type WrappedSettingsInput = z.infer<typeof WrappedSettingsInput>;
export type WrappedSettingsData = WrappedData;

// POST /api/sessions/[id]/wrapped/step ---------------------------------------------------
// The teacher shows another card (students follow) or ends the Wrapped.
export const WrappedStepInput = z.object({
  step: z.number().int().min(-1).max(WRAPPED_MAX_STEP),
  finished: z.boolean().optional(),
});
export type WrappedStepInput = z.infer<typeof WrappedStepInput>;
export type WrappedStepData = WrappedControl;

// ===========================================================================
// AI outputs owned by routes (Structured Outputs schemas)
// ===========================================================================

/** POST /api/sessions: the AI picks 3–5 problem ids from the topic's bank. */
export const ProblemPickOutput = z.object({
  problems: z
    .array(z.object({ problemId: z.string(), reason: z.string() }))
    .min(3)
    .max(5),
});
export type ProblemPickOutput = z.infer<typeof ProblemPickOutput>;

/** POST /api/explanations: one rating per code line. */
export const ExplanationOutput = z.object({
  lines: z.array(
    z.object({
      index: z.number(),
      rating: z.enum(EXPLANATION_RATINGS),
      feedback: z.string(),
    }),
  ),
  misconceptionCode: z.string(),
  confidence: z.number(),
  reasoning: z.string(),
});
export type ExplanationOutput = z.infer<typeof ExplanationOutput>;

/**
 * GET /api/sessions/[id]/wrapped: every text of the Wrapped in one call. The
 * numbers are never here: the screen shows the computed ones.
 */
export const WrappedCopyOutput = z.object({
  numbersQuip: z.string(),
  kryptoniteHeadline: z.string(),
  kryptoniteLine: z.string(),
  /** One comment per blooper candidate, funniest first. */
  bloopers: z.array(z.object({ id: z.string(), comment: z.string() })),
  telepathyQuip: z.string(),
  superpowerLine: z.string(),
  /** One title per student ref. */
  titles: z.array(z.object({ ref: z.string(), title: z.string() })),
});
export type WrappedCopyOutput = z.infer<typeof WrappedCopyOutput>;

/** POST /api/sessions/[id]/class-hints/draft: one hint for the whole class. */
export const ClassHintDraftOutput = z.object({ text: z.string() });
export type ClassHintDraftOutput = z.infer<typeof ClassHintDraftOutput>;

// ---------------------------------------------------------------------------
// Helpers shared by front and back
// ---------------------------------------------------------------------------

/**
 * State of a student in the session, from their progress on each session
 * problem (the heatmap route and the screens use this same rule):
 *   - not_started: no attempt on any problem;
 *   - solved: every session problem solved;
 *   - stuck: an unsolved problem with HINT_STREAK_THRESHOLD wrong blocks in a row;
 *   - ahead: at least half of the session problems solved;
 *   - working: anything else.
 */
export function deriveStudentState(
  progress: readonly Pick<StudentProblemProgress, "attempted" | "solved" | "wrongStreak">[],
): StudentState {
  if (!progress.some((p) => p.attempted)) return "not_started";
  const solved = progress.filter((p) => p.solved).length;
  if (solved === progress.length) return "solved";
  if (progress.some((p) => !p.solved && p.wrongStreak >= HINT_STREAK_THRESHOLD)) return "stuck";
  if (solved * 2 >= progress.length) return "ahead";
  return "working";
}

/**
 * Variable names a blocks problem fixes, derived from its solution: targets of
 * assignments and `for` loop variables, in order of appearance. Server-side
 * only input (the solution), but the output is safe to send to students.
 */
export function deriveVariables(solutionLines: readonly string[]): string[] {
  const names: string[] = [];
  const add = (name: string) => {
    if (!names.includes(name)) names.push(name);
  };
  for (const raw of solutionLines) {
    const line = raw.trim();
    const loop = /^for\s+([A-Za-z_]\w*)\s+in\b/.exec(line);
    if (loop) {
      add(loop[1]);
      continue;
    }
    const assign = /^([A-Za-z_]\w*)\s*(?:[+\-*/%]|\/\/|\*\*)?=(?!=)/.exec(line);
    if (assign) add(assign[1]);
  }
  return names;
}
