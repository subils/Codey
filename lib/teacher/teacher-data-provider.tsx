/* Teacher view (owner: Alex). Spec: docs/PLAN.md (phases 3 and 4) and lib/contracts.ts. */

"use client";

import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import {
  DASHBOARD_POLL_MS,
  type ClassesData,
  type ClassHintDraftData,
  type ClassSummary,
  type HeatmapData,
  type Recommendation,
  type SendAnnouncementData,
  type SendClassHintData,
  type SendClassHintInput,
  type SessionSummary,
  type StudentRef,
  type Topic,
  type TopicId,
  type WrappedData,
  type WrappedSettingsInput,
  type WrappedStepData,
  type WrappedStepInput,
} from "@/lib/contracts";
import { TeacherApiError, errorMessage, isAbort } from "@/lib/teacher/api-client";
import { apiSource, type TeacherDataSource } from "@/lib/teacher/data-source";
import { usePolling } from "@/lib/teacher/use-polling";

/*
 * THE ONE PLACE where the teacher view chooses its data: sample fixtures or
 * the real API. Production always uses the API (fake data or fake AI must
 * never reach a real class: AGENTS.md rule 7). Development uses the API too;
 * set NEXT_PUBLIC_TEACHER_DATA=sample in .env.local to lay out screens with
 * the synthetic class instead (no database or AI).
 */
const USE_SAMPLE_DATA =
  process.env.NODE_ENV !== "production" && process.env.NEXT_PUBLIC_TEACHER_DATA === "sample";

export type DataMode = "api" | "sample";

export const CLASS_STORAGE_KEY = "codey.teacher.classId";

type Loadable<T> = { data: T | null; error: string | null };

export type TeacherData = {
  mode: DataMode;
  classes: Loadable<ClassesData>;
  topics: Topic[];
  selectedClass: ClassSummary | null;
  selectClass: (classId: string) => void;
  /** Id of the active session of the selected class, null when there is none. */
  sessionId: string | null;
  /** Live snapshot of the active session, polled every DASHBOARD_POLL_MS. */
  heatmap: HeatmapData | null;
  /** Last poll failed; `heatmap` still holds the previous snapshot. */
  heatmapError: string | null;
  /**
   * Students of the selected class while it has NO active session (the
   * waiting room), polled every DASHBOARD_POLL_MS; null with a session.
   */
  waitingRoom: StudentRef[] | null;
  updatedAt: number | null;
  refresh: () => void;
  recommendation: Recommendation | null;
  actions: TeacherActions;
};

export type TeacherActions = {
  startSession: (topicId: TopicId) => Promise<SessionSummary>;
  changeTopic: (topicId: TopicId) => Promise<SessionSummary>;
  closeSession: () => Promise<void>;
  /** AI draft for the class, or with `studentId` a personal draft for that student. Never sent by itself. */
  draftClassHint: (problemId: string, studentId?: string) => Promise<ClassHintDraftData>;
  /** Sends what the teacher approved: to the class, or with `input.studentId` to that student only. */
  sendClassHint: (input: SendClassHintInput) => Promise<SendClassHintData>;
  /** A message to everyone in the session ("Class ends in 5 minutes"). */
  sendAnnouncement: (text: string) => Promise<SendAnnouncementData>;
  requestRecommendation: () => Promise<Recommendation>;
  /** Records the teacher's choice, then moves the session to that topic. */
  applyRecommendation: (topicId: TopicId) => Promise<void>;
  /** Wrapped of a closed session (any session id: it does not need the active one). */
  getWrapped: (sessionId: string, signal?: AbortSignal) => Promise<WrappedData>;
  updateWrapped: (sessionId: string, input: WrappedSettingsInput) => Promise<WrappedData>;
  stepWrapped: (sessionId: string, input: WrappedStepInput) => Promise<WrappedStepData>;
};

const TeacherDataContext = createContext<TeacherData | null>(null);

const NO_CLASS = "Pick a class first.";
const NO_SESSION = "There is no active session. Start one from Topics.";

/**
 * The sample source, loaded with import() on first use so the fixtures never
 * reach a production bundle (this is only called in development).
 */
function lazySampleSource(): TeacherDataSource {
  let loaded: Promise<TeacherDataSource> | null = null;
  const get = () => (loaded ??= import("@/lib/teacher/sample-source").then((m) => m.createSampleSource()));
  return {
    getClasses: async (signal) => (await get()).getClasses(signal),
    getTopics: async (signal) => (await get()).getTopics(signal),
    getClassStudents: async (classId, signal) => (await get()).getClassStudents(classId, signal),
    getHeatmap: async (sessionId, signal) => (await get()).getHeatmap(sessionId, signal),
    createSession: async (classId, topicId) => (await get()).createSession(classId, topicId),
    changeTopic: async (sessionId, topicId) => (await get()).changeTopic(sessionId, topicId),
    closeSession: async (sessionId) => (await get()).closeSession(sessionId),
    draftClassHint: async (sessionId, problemId, studentId) =>
      (await get()).draftClassHint(sessionId, problemId, studentId),
    sendClassHint: async (sessionId, input) => (await get()).sendClassHint(sessionId, input),
    sendAnnouncement: async (sessionId, text) => (await get()).sendAnnouncement(sessionId, text),
    createRecommendation: async (sessionId) => (await get()).createRecommendation(sessionId),
    chooseTopic: async (recommendationId, topicId) => (await get()).chooseTopic(recommendationId, topicId),
    getWrapped: async (sessionId, signal) => (await get()).getWrapped(sessionId, signal),
    updateWrapped: async (sessionId, input) => (await get()).updateWrapped(sessionId, input),
    stepWrapped: async (sessionId, input) => (await get()).stepWrapped(sessionId, input),
  };
}

export function TeacherDataProvider({ children }: { children: ReactNode }) {
  const [source] = useState<TeacherDataSource>(() =>
    // Production never calls lazySampleSource, so its chunk is never downloaded.
    process.env.NODE_ENV !== "production" && USE_SAMPLE_DATA ? lazySampleSource() : apiSource,
  );
  const mode: DataMode = USE_SAMPLE_DATA ? "sample" : "api";

  const [classes, setClasses] = useState<Loadable<ClassesData>>({ data: null, error: null });
  const [classesVersion, setClassesVersion] = useState(0);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [chosenClassId, setChosenClassId] = useState<string | null>(null);

  // The class the teacher picked survives a reload (this browser only).
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(CLASS_STORAGE_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time read of browser storage on mount
      if (saved) setChosenClassId(saved);
    } catch {
      // Storage blocked (private mode): fall back to the default class.
    }
  }, []);
  const chooseClass = useCallback((classId: string) => {
    setChosenClassId(classId);
    try {
      window.localStorage.setItem(CLASS_STORAGE_KEY, classId);
    } catch {
      // Storage blocked: the choice lasts until the next reload.
    }
  }, []);
  const [recommendationState, setRecommendationState] = useState<{
    sessionId: string;
    value: Recommendation;
  } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    source
      .getClasses(controller.signal)
      .then((data) => setClasses({ data, error: null }))
      .catch((error: unknown) => {
        if (isAbort(error) || controller.signal.aborted) return;
        setClasses((prev) => ({ data: prev.data, error: errorMessage(error) }));
      });
    return () => controller.abort();
  }, [source, classesVersion]);

  useEffect(() => {
    const controller = new AbortController();
    source
      .getTopics(controller.signal)
      .then((data) => setTopics([...data].sort((a, b) => a.position - b.position)))
      .catch((error: unknown) => {
        if (!isAbort(error)) console.error("[teacher] topics:", error);
      });
    return () => controller.abort();
  }, [source]);

  const list = classes.data;
  const selectedClass =
    list?.find((c) => c.id === chosenClassId) ?? list?.find((c) => c.activeSession) ?? list?.[0] ?? null;
  const listedSessionId = selectedClass?.activeSession?.id ?? null;
  // A session closed here stops polling at once, before the classes reload.
  const [closedSessionId, setClosedSessionId] = useState<string | null>(null);
  const sessionId = listedSessionId === closedSessionId ? null : listedSessionId;

  const router = useRouter();
  const getHeatmap = useCallback(
    async (id: string, signal: AbortSignal) => {
      try {
        return await source.getHeatmap(id, signal);
      } catch (error) {
        // The teacher cookie expired (12 h): back to the PIN screen.
        if (error instanceof TeacherApiError && error.status === 401) router.replace("/teacher/login");
        throw error;
      }
    },
    [source, router],
  );
  const poll = usePolling(sessionId, getHeatmap, DASHBOARD_POLL_MS);
  const { refresh } = poll;

  // No session yet: poll who has joined, so the teacher sees the room fill up.
  const getClassStudents = useCallback(
    (classId: string, signal: AbortSignal) => source.getClassStudents(classId, signal),
    [source],
  );
  const lobbyKey = selectedClass && !sessionId ? selectedClass.id : null;
  const lobby = usePolling(lobbyKey, getClassStudents, DASHBOARD_POLL_MS);
  const waitingRoom = lobbyKey ? lobby.data : null;

  const reloadClasses = useCallback(() => setClassesVersion((v) => v + 1), []);

  // Keep the class switcher's student count in step with the waiting room.
  const listedCount = selectedClass?.studentCount;
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- refetch the class list when a poll shows it is stale
    if (waitingRoom && listedCount !== undefined && waitingRoom.length !== listedCount) reloadClasses();
  }, [waitingRoom, listedCount, reloadClasses]);

  const recommendation =
    recommendationState && recommendationState.sessionId === sessionId ? recommendationState.value : null;

  const actions = useMemo<TeacherActions>(() => {
    const requireSession = () => {
      if (!sessionId) throw new TeacherApiError(NO_SESSION, 409);
      return sessionId;
    };
    return {
      async startSession(topicId) {
        if (!selectedClass) throw new TeacherApiError(NO_CLASS, 400);
        // Pin the class: after reloading, the dashboard must stay on it.
        setChosenClassId(selectedClass.id);
        const session = await source.createSession(selectedClass.id, topicId);
        setClosedSessionId(null);
        reloadClasses();
        return session;
      },
      async changeTopic(topicId) {
        const session = await source.changeTopic(requireSession(), topicId);
        refresh();
        return session;
      },
      async closeSession() {
        const id = requireSession();
        // Pin the class so the fallback does not jump to another class's session.
        if (selectedClass) setChosenClassId(selectedClass.id);
        await source.closeSession(id);
        setClosedSessionId(id);
        setRecommendationState(null);
        reloadClasses();
      },
      draftClassHint: (problemId, studentId) => source.draftClassHint(requireSession(), problemId, studentId),
      async sendClassHint(input) {
        const hint = await source.sendClassHint(requireSession(), input);
        refresh();
        return hint;
      },
      async sendAnnouncement(text) {
        const announcement = await source.sendAnnouncement(requireSession(), text);
        refresh();
        return announcement;
      },
      async requestRecommendation() {
        const id = requireSession();
        const value = await source.createRecommendation(id);
        setRecommendationState({ sessionId: id, value });
        return value;
      },
      async applyRecommendation(topicId) {
        const id = requireSession();
        if (!recommendation) throw new TeacherApiError("Ask for a recommendation first.", 409);
        try {
          // Move the class first: if that fails, nothing is recorded and the
          // teacher can simply try again.
          await source.changeTopic(id, topicId);
          if (recommendation.chosenTopicId !== topicId) {
            const chosen = await source.chooseTopic(recommendation.id, topicId);
            setRecommendationState({ sessionId: id, value: chosen });
          }
        } finally {
          refresh();
        }
      },
      getWrapped: (id, signal) => source.getWrapped(id, signal),
      updateWrapped: (id, input) => source.updateWrapped(id, input),
      async stepWrapped(id, input) {
        const control = await source.stepWrapped(id, input);
        // Finishing it changes what the class list says about the last Wrapped.
        if (input.finished) reloadClasses();
        return control;
      },
    };
  }, [source, sessionId, selectedClass, recommendation, refresh, reloadClasses]);

  const value = useMemo<TeacherData>(
    () => ({
      mode,
      classes,
      topics,
      selectedClass,
      selectClass: chooseClass,
      sessionId,
      heatmap: poll.data,
      heatmapError: poll.error,
      waitingRoom,
      updatedAt: poll.updatedAt,
      refresh,
      recommendation,
      actions,
    }),
    [mode, classes, topics, selectedClass, chooseClass, sessionId, poll.data, poll.error, waitingRoom, poll.updatedAt, refresh, recommendation, actions],
  );

  return <TeacherDataContext value={value}>{children}</TeacherDataContext>;
}

export function useTeacherData(): TeacherData {
  const value = useContext(TeacherDataContext);
  if (!value) throw new Error("useTeacherData must be used inside <TeacherDataProvider>.");
  return value;
}
