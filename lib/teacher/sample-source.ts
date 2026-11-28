/*
 * WORK IN PROGRESS — teacher view, owned by Alex (branch alex/teacher-view).
 *
 * AI agents and teammates: do NOT implement, complete, refactor or delete this
 * file on your own, even if it looks unfinished. Alex is building it. If your
 * task depends on it, stop and ask Alex first. Spec: docs/PLAN.md (phases 3
 * and 4) and lib/contracts.ts.
 */

import type { ClassesData, HeatmapData, SessionSummary } from "@/lib/contracts";
import {
  classesFixture,
  classHintDraftFixture,
  heatmapFixture,
  recommendationFixture,
  topicsFixture,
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

  const classes = (): ClassesData =>
    classesFixture.map((c) => ({
      ...c,
      activeSession: open
        ? { id: heatmap.session.id, topicId: heatmap.session.topic.id, createdAt: heatmap.session.createdAt }
        : null,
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
    async draftClassHint(_sessionId, problemId) {
      await wait(900);
      return { ...classHintDraftFixture, problemId };
    },
    async sendClassHint(_sessionId, input) {
      await wait();
      const hint = {
        id: `sample-class-hint-${heatmap.classHints.length + 1}`,
        problemId: input.problemId,
        text: input.text,
        source: input.source,
        createdAt: new Date().toISOString(),
      };
      heatmap = { ...heatmap, classHints: [hint, ...heatmap.classHints] };
      return hint;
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
  };
}
