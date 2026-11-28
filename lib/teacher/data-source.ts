/* Teacher view (owner: Alex). Spec: docs/PLAN.md (phases 3 and 4) and lib/contracts.ts. */

import {
  API,
  type ChangeTopicData,
  type ChooseTopicData,
  type ClassesData,
  type ClassStudentsData,
  type ClassHintDraftData,
  type CloseSessionData,
  type CreateRecommendationData,
  type CreateSessionData,
  type HeatmapData,
  type SendAnnouncementData,
  type SendClassHintData,
  type SendClassHintInput,
  type TopicId,
  type TopicsData,
  type WrappedData,
  type WrappedSettingsInput,
  type WrappedStepData,
  type WrappedStepInput,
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
  getClassStudents(classId: string, signal?: AbortSignal): Promise<ClassStudentsData>;
  getHeatmap(sessionId: string, signal?: AbortSignal): Promise<HeatmapData>;
  createSession(classId: string, topicId: TopicId): Promise<CreateSessionData>;
  changeTopic(sessionId: string, topicId: TopicId): Promise<ChangeTopicData>;
  closeSession(sessionId: string): Promise<CloseSessionData>;
  /** AI draft for the whole class, or with `studentId` a personal draft from that student's own lines. */
  draftClassHint(sessionId: string, problemId: string, studentId?: string): Promise<ClassHintDraftData>;
  sendClassHint(sessionId: string, input: SendClassHintInput): Promise<SendClassHintData>;
  sendAnnouncement(sessionId: string, text: string): Promise<SendAnnouncementData>;
  createRecommendation(sessionId: string): Promise<CreateRecommendationData>;
  chooseTopic(recommendationId: string, chosenTopicId: TopicId): Promise<ChooseTopicData>;
  /** The Wrapped of a closed session (the first call writes its texts with the AI). */
  getWrapped(sessionId: string, signal?: AbortSignal): Promise<WrappedData>;
  updateWrapped(sessionId: string, input: WrappedSettingsInput): Promise<WrappedData>;
  stepWrapped(sessionId: string, input: WrappedStepInput): Promise<WrappedStepData>;
};

export const apiSource: TeacherDataSource = {
  getClasses: (signal) => apiRequest(API.classes, { signal }),
  getTopics: (signal) => apiRequest(API.topics, { signal }),
  getClassStudents: (classId, signal) => apiRequest(API.classStudents(classId), { signal }),
  getHeatmap: (sessionId, signal) => apiRequest(API.heatmap(sessionId), { signal }),
  createSession: (classId, topicId) => apiRequest(API.sessions, { method: "POST", body: { classId, topicId } }),
  changeTopic: (sessionId, topicId) => apiRequest(API.sessionTopic(sessionId), { method: "POST", body: { topicId } }),
  closeSession: (sessionId) => apiRequest(API.closeSession(sessionId), { method: "POST" }),
  draftClassHint: (sessionId, problemId, studentId) =>
    apiRequest(API.classHintDraft(sessionId), {
      method: "POST",
      body: studentId ? { problemId, studentId } : { problemId },
    }),
  sendClassHint: (sessionId, input) => apiRequest(API.classHints(sessionId), { method: "POST", body: input }),
  sendAnnouncement: (sessionId, text) => apiRequest(API.announcements(sessionId), { method: "POST", body: { text } }),
  createRecommendation: (sessionId) => apiRequest(API.recommendations(sessionId), { method: "POST" }),
  chooseTopic: (recommendationId, chosenTopicId) =>
    apiRequest(API.recommendation(recommendationId), { method: "PATCH", body: { chosenTopicId } }),
  getWrapped: (sessionId, signal) => apiRequest(API.wrapped(sessionId), { signal }),
  updateWrapped: (sessionId, input) => apiRequest(API.wrapped(sessionId), { method: "PATCH", body: input }),
  stepWrapped: (sessionId, input) => apiRequest(API.wrappedStep(sessionId), { method: "POST", body: input }),
};
