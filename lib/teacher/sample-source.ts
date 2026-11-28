/* Teacher view (owner: Alex). Spec: docs/PLAN.md (phases 3 and 4) and lib/contracts.ts. */

import type { ClassesData, HeatmapData, SessionSummary, WrappedCard, WrappedData } from "@/lib/contracts";
import {
  classesFixture,
  classHintDraftFixture,
  heatmapFixture,
  recommendationFixture,
  topicsFixture,
  wrappedFixture,
} from "@/lib/contracts.fixtures";
import { TeacherApiError } from "@/lib/teacher/api-client";
import type { TeacherDataSource } from "@/lib/teacher/data-source";

/*
 * Sample data source: DEVELOPMENT ONLY, never in production (AGENTS.md
 * rule 7). The provider loads it with import() behind a development check, so
 * it stays out of production bundles.
 */

/** Short pause so loading states can be seen while developing. */
const SAMPLE_DELAY_MS = 350;
const NEEDS_API = "Sample data: this needs the real API (the AI picks new problems there).";

/** Personal draft of the sample class (labelled as sample, never shown in production). */
const SAMPLE_PERSONAL_DRAFT = (name: string) =>
  `(sample) ${name}, look at your third line. Write down every value i takes when n = 5: which one never shows up?`;

const wait = (ms = SAMPLE_DELAY_MS) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * In-memory sample source shaped like the DEMO01 seed. Topic changes to a
 * topic that already has problems, hints and closing the session work on a
 * local copy; anything that needs the AI to pick problems throws.
 */
export function createSampleSource(): TeacherDataSource {
  let heatmap: HeatmapData = heatmapFixture;
  let open = true;
  let recommendation = recommendationFixture;
  // The sample Wrapped starts in the teacher's preview, like a fresh one.
  let wrapped: WrappedData = { ...wrappedFixture, control: { ...wrappedFixture.control, step: -1 } };

  /** The fixture with the teacher's settings applied (names hidden, blooper skipped). */
  const wrappedView = (): WrappedData => {
    const hide = wrapped.control.hideNames;
    const strip = <T extends { name: string | null }>(p: T): T => (hide ? { ...p, name: null } : p);
    const choice = wrapped.backstage?.blooperChoice ?? 0;
    const option = wrapped.backstage?.bloopers[choice];
    const cards = wrappedFixture.cards.flatMap((card): WrappedCard[] => {
      if (card.kind === "blooper") return option ? [{ ...card, ...option }] : [];
      if (card.kind === "intro" || card.kind === "photo") return [{ ...card, people: card.people.map(strip) }];
      if (card.kind === "telepathy") return [{ ...card, pair: [strip(card.pair[0]), strip(card.pair[1])] as typeof card.pair }];
      if (card.kind === "awards") return [{ ...card, awards: card.awards.map((a) => ({ ...a, person: strip(a.person) })) }];
      if (card.kind === "titles") return [{ ...card, entries: card.entries.map((e) => ({ ...e, person: strip(e.person) })) }];
      return [card];
    });
    return { ...wrapped, cards };
  };

  const classes = (): ClassesData =>
    classesFixture.map((c) => ({
      ...c,
      activeSession: open
        ? { id: heatmap.session.id, topicId: heatmap.session.topic.id, createdAt: heatmap.session.createdAt }
        : null,
      lastWrapped: open ? null : { sessionId: heatmap.session.id, closedAt: wrappedFixture.closedAt },
    }));

  const summary = (): SessionSummary => heatmap.session;

  return {
    async getClasses() {
      await wait(150);
      return classes();
    },
    async getTopics() {
      await wait(150);
      return topicsFixture;
    },
    async getClassStudents() {
      await wait(150);
      return heatmap.students.map(({ id, name, isSimulated }) => ({ id, name, isSimulated }));
    },
    async getHeatmap(sessionId) {
      await wait(150);
      if (!open || sessionId !== heatmap.session.id) throw new TeacherApiError("This session is closed.", 404);
      return { ...heatmap, generatedAt: new Date().toISOString() };
    },
    async createSession() {
      await wait();
      // Re-opens the sample session: choosing new problems needs the AI.
      open = true;
      heatmap = heatmapFixture;
      return summary();
    },
    async changeTopic(_sessionId, topicId) {
      await wait();
      if (!heatmap.problems.some((p) => p.topicId === topicId)) throw new TeacherApiError(NEEDS_API, 501);
      const topic = topicsFixture.find((t) => t.id === topicId)!;
      heatmap = { ...heatmap, session: { ...heatmap.session, topic } };
      return summary();
    },
    async closeSession(sessionId) {
      await wait();
      open = false;
      return { id: sessionId, status: "closed" };
    },
    async draftClassHint(_sessionId, problemId, studentId) {
      await wait(900);
      if (studentId) {
        const name = heatmap.students.find((s) => s.id === studentId)?.name.split(" ")[0] ?? "you";
        return { problemId, text: SAMPLE_PERSONAL_DRAFT(name) };
      }
      return { ...classHintDraftFixture, problemId };
    },
    async sendClassHint(_sessionId, input) {
      await wait();
      const hint = {
        id: `sample-class-hint-${heatmap.classHints.length + 1}`,
        problemId: input.problemId,
        studentId: input.studentId ?? null,
        text: input.text,
        source: input.source,
        createdAt: new Date().toISOString(),
      };
      heatmap = { ...heatmap, classHints: [hint, ...heatmap.classHints] };
      return hint;
    },
    async sendAnnouncement(_sessionId, text) {
      await wait();
      const announcement = {
        id: `sample-announcement-${heatmap.announcements.length + 1}`,
        text: text.trim(),
        createdAt: new Date().toISOString(),
      };
      heatmap = { ...heatmap, announcements: [announcement, ...heatmap.announcements] };
      return announcement;
    },
    async createRecommendation() {
      await wait(1200);
      recommendation = { ...recommendationFixture, createdAt: new Date().toISOString() };
      return recommendation;
    },
    async chooseTopic(_recommendationId, chosenTopicId) {
      await wait();
      recommendation = { ...recommendation, chosenTopicId };
      return recommendation;
    },
    async getWrapped() {
      await wait(1200);
      return wrappedView();
    },
    async updateWrapped(_sessionId, input) {
      await wait();
      const control = { ...wrapped.control, revision: wrapped.control.revision + 1 };
      if (input.hideNames !== undefined) control.hideNames = input.hideNames;
      const backstage = wrapped.backstage && input.blooperChoice !== undefined
        ? { ...wrapped.backstage, blooperChoice: input.blooperChoice }
        : wrapped.backstage;
      wrapped = { ...wrapped, control, backstage };
      return wrappedView();
    },
    async stepWrapped(_sessionId, input) {
      await wait(120);
      wrapped = { ...wrapped, control: { ...wrapped.control, step: input.step, finished: input.finished ?? wrapped.control.finished } };
      return wrapped.control;
    },
  };
}
