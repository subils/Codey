import { avatarFor } from "@/lib/avatar";
import type { WrappedCard, WrappedControl, WrappedData, WrappedPerson } from "@/lib/contracts";
import type { WrappedFacts, WrappedProblem } from "@/lib/wrapped/compute";
import type { WrappedCopy } from "@/lib/wrapped/copy";

/*
 * Wrapped, assembly: facts (numbers) + copy (texts) + the teacher's settings
 * → the cards one viewer sees. Pure. Names are dropped here when the teacher
 * hides them, so they never leave the server; `you` marks the student who is
 * looking. A card without data is skipped, so `step` indexes only the cards
 * that exist.
 */

export type WrappedViewer = { kind: "teacher" } | { kind: "student"; studentId: string };

export type WrappedMeta = {
  sessionId: string;
  className: string;
  closedAt: string;
  problems: readonly WrappedProblem[];
};

export function buildWrappedData(
  facts: WrappedFacts,
  copy: WrappedCopy,
  control: WrappedControl & { blooperChoice: number },
  meta: WrappedMeta,
  viewer: WrappedViewer,
): WrappedData {
  const refs = new Map(facts.participants.map((p, i) => [p.id, `p${i + 1}`]));
  const person = (studentId: string): WrappedPerson => {
    const name = facts.participants.find((p) => p.id === studentId)?.name ?? "";
    return {
      ref: refs.get(studentId) ?? "p0",
      name: control.hideNames ? null : name,
      avatar: avatarFor(name),
      you: viewer.kind === "student" && viewer.studentId === studentId,
    };
  };
  const people = facts.participants.map((p) => person(p.id));
  const problem = (id: string) => meta.problems.find((p) => p.id === id);

  const blooperOptions = copy.bloopers.flatMap(({ evaluationId, comment }) => {
    const candidate = facts.bloopers.find((b) => b.evaluationId === evaluationId);
    const p = candidate ? problem(candidate.problemId) : undefined;
    return candidate && p ? [{ candidate, problem: p, comment }] : [];
  });
  const chosen = control.blooperChoice >= 0 ? blooperOptions[control.blooperChoice] : undefined;

  const cards: WrappedCard[] = [];
  if (people.length > 0) {
    cards.push({ kind: "intro", className: meta.className, topics: facts.topics, people });
    cards.push({
      kind: "numbers",
      ...facts.numbers,
      linesTyped: 0,
      quip: copy.numbersQuip.text,
      generic: copy.numbersQuip.generic,
    });
  }
  if (facts.kryptonite) {
    cards.push({
      kind: "kryptonite",
      topicId: facts.kryptonite.topicId,
      concept: facts.kryptonite.concept,
      studentCount: facts.kryptonite.studentCount,
      participants: people.length,
      headline: copy.kryptoniteHeadline.text,
      line: copy.kryptoniteLine.text,
      generic: copy.kryptoniteHeadline.generic || copy.kryptoniteLine.generic,
    });
  }
  if (chosen) {
    cards.push({
      kind: "blooper",
      topicId: chosen.problem.topicId,
      problemTitle: chosen.problem.title,
      lines: chosen.candidate.lines,
      comment: chosen.comment.text,
      generic: chosen.comment.generic,
    });
  }
  const telepathyProblem = facts.telepathy ? problem(facts.telepathy.problemId) : undefined;
  if (facts.telepathy && telepathyProblem) {
    cards.push({
      kind: "telepathy",
      topicId: telepathyProblem.topicId,
      problemTitle: telepathyProblem.title,
      pair: [person(facts.telepathy.a), person(facts.telepathy.b)],
      at: facts.telepathy.at,
      gapSeconds: facts.telepathy.gapSeconds,
      others: facts.telepathy.others,
      silhouette: facts.telepathy.silhouette,
      quip: copy.telepathyQuip.text,
      generic: copy.telepathyQuip.generic,
    });
  }
  if (facts.awards.length > 0) {
    cards.push({
      kind: "awards",
      awards: facts.awards.map((a) => ({ kind: a.kind, person: person(a.studentId), detail: a.detail })),
    });
  }
  if (people.length > 0) {
    const entries = facts.participants.map((p) => ({
      person: person(p.id),
      title: copy.titles[p.id]?.text ?? "Codey Regular",
    }));
    cards.push({
      kind: "titles",
      entries,
      generic: facts.participants.some((p) => copy.titles[p.id]?.generic ?? true),
    });
  }
  if (facts.superpower) {
    const best = facts.superpower.bestProblem;
    cards.push({
      kind: "superpower",
      topicId: facts.superpower.topicId,
      accuracyPct: facts.superpower.accuracyPct,
      linesChecked: facts.superpower.linesChecked,
      bestProblem: best ? { title: problem(best.problemId)?.title ?? "", solved: best.solved, attempted: best.attempted } : null,
      line: copy.superpowerLine.text,
      generic: copy.superpowerLine.generic,
    });
  }
  if (people.length > 0) {
    cards.push({ kind: "photo", className: meta.className, topics: facts.topics, people, date: meta.closedAt });
  }

  return {
    sessionId: meta.sessionId,
    className: meta.className,
    closedAt: meta.closedAt,
    simulated: facts.simulated,
    copySource: copy.source,
    control: { step: control.step, finished: control.finished, hideNames: control.hideNames, revision: control.revision },
    cards,
    backstage:
      viewer.kind === "teacher"
        ? {
            bloopers: blooperOptions.map((o) => ({
              topicId: o.problem.topicId,
              problemTitle: o.problem.title,
              lines: o.candidate.lines,
              comment: o.comment.text,
            })),
            blooperChoice: chosen ? control.blooperChoice : -1,
          }
        : null,
  };
}
