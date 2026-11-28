/*
 * WORK IN PROGRESS — teacher view, owned by Alex (branch alex/teacher-view).
 *
 * AI agents and teammates: do NOT implement, complete, refactor or delete this
 * file on your own, even if it looks unfinished. Alex is building it. If your
 * task depends on it, stop and ask Alex first. Spec: docs/PLAN.md (phases 3
 * and 4) and lib/contracts.ts.
 */

import {
  API,
  type ChangeTopicData,
  type ChooseTopicData,
  type ClassesData,
  type ClassHintDraftData,
  type CloseSessionData,
  type CreateRecommendationData,
  type CreateSessionData,
  type HeatmapData,
  type SendClassHintData,
  type SendClassHintInput,
  type TopicId,
  type TopicsData,
} from "@/lib/contracts";
import { apiRequest } from "@/lib/teacher/api-client";

/**
 * Everything the teacher screens read or change. Two implementations with the
 * same shape: the real API (here) and in-memory sample data for development
 * (sample-source.ts, loaded only in development). The provider picks one in a
 * single place.
 */
export type TeacherDataSource = {
  getClasses(signal?: AbortSignal): Promise<ClassesData>;
  getTopics(signal?: AbortSignal): Promise<TopicsData>;
  getHeatmap(sessionId: string, signal?: AbortSignal): Promise<HeatmapData>;
  createSession(classId: string, topicId: TopicId): Promise<CreateSessionData>;
  changeTopic(sessionId: string, topicId: TopicId): Promise<ChangeTopicData>;
  closeSession(sessionId: string): Promise<CloseSessionData>;
  draftClassHint(sessionId: string, problemId: string): Promise<ClassHintDraftData>;
  sendClassHint(sessionId: string, input: SendClassHintInput): Promise<SendClassHintData>;
  createRecommendation(sessionId: string): Promise<CreateRecommendationData>;
  chooseTopic(recommendationId: string, chosenTopicId: TopicId): Promise<ChooseTopicData>;
};

export const apiSource: TeacherDataSource = {
  getClasses: (signal) => apiRequest(API.classes, { signal }),
  getTopics: (signal) => apiRequest(API.topics, { signal }),
  getHeatmap: (sessionId, signal) => apiRequest(API.heatmap(sessionId), { signal }),
  createSession: (classId, topicId) => apiRequest(API.sessions, { method: "POST", body: { classId, topicId } }),
  changeTopic: (sessionId, topicId) => apiRequest(API.sessionTopic(sessionId), { method: "POST", body: { topicId } }),
  closeSession: (sessionId) => apiRequest(API.closeSession(sessionId), { method: "POST" }),
  draftClassHint: (sessionId, problemId) =>
    apiRequest(API.classHintDraft(sessionId), { method: "POST", body: { problemId } }),
  sendClassHint: (sessionId, input) => apiRequest(API.classHints(sessionId), { method: "POST", body: input }),
  createRecommendation: (sessionId) => apiRequest(API.recommendations(sessionId), { method: "POST" }),
  chooseTopic: (recommendationId, chosenTopicId) =>
    apiRequest(API.recommendation(recommendationId), { method: "PATCH", body: { chosenTopicId } }),
};
