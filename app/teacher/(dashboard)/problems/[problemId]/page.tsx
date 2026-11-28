/* Teacher view (owner: Alex). Spec: docs/PLAN.md (phases 3 and 4) and lib/contracts.ts. */

import { ProblemScreen } from "@/components/teacher/screens/problem-screen";

export default async function ProblemPage({ params }: PageProps<"/teacher/problems/[problemId]">) {
  const { problemId } = await params;
  return <ProblemScreen problemId={decodeURIComponent(problemId)} />;
}
