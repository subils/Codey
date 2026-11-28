/**
 * Topic switch test: `npm run test:topic-switch`.
 * Checks the pure rules of lib/teacher/topic-switch.ts (same as the
 * ChangeTopicInput contract): unchanged, switch only, or append new problems.
 */
import { appendablePicks, planTopicSwitch, type SwitchableSession } from "../lib/teacher/topic-switch";

let failures = 0;
const check = (label: string, cond: boolean, detail = "") => {
  if (cond) console.log(`✓ ${label}`);
  else {
    failures++;
    console.error(`✗ ${label}${detail ? `\n  ${detail}` : ""}`);
  }
};

// A morning that started on variables and moved to loops.
const session: SwitchableSession = {
  status: "active",
  topicId: "loops",
  problems: [
    { problemId: "variables-sum-two", topicId: "variables", position: 1 },
    { problemId: "variables-swap", topicId: "variables", position: 2 },
    { problemId: "loops-sum-to-n", topicId: "loops", position: 3 },
  ],
};

// --- planTopicSwitch -----------------------------------------------------------------
{
  const plan = planTopicSwitch(session, "loops");
  check("rule 1: same topic → unchanged", plan.kind === "unchanged", JSON.stringify(plan));
}
{
  const plan = planTopicSwitch(session, "variables");
  check("rule 2: topic already in the session → switch only, no AI", plan.kind === "switch_only", JSON.stringify(plan));
}
{
  const plan = planTopicSwitch(session, "conditionals");
  check("rule 3: new topic → append", plan.kind === "append", JSON.stringify(plan));
  if (plan.kind === "append") {
    check("new problems start after the last position", plan.firstPosition === 4, `got ${plan.firstPosition}`);
    check(
      "problems already in the session are excluded",
      JSON.stringify(plan.alreadyInSession) === JSON.stringify(["variables-sum-two", "variables-swap", "loops-sum-to-n"]),
    );
  }
}
{
  const plan = planTopicSwitch({ ...session, status: "closed" }, "conditionals");
  check("closed session is rejected with 409", plan.kind === "rejected" && plan.status === 409);
}
{
  const plan = planTopicSwitch({ ...session, status: "closed" }, "loops");
  check("closed session is rejected even on the same topic", plan.kind === "rejected");
}
{
  const plan = planTopicSwitch({ ...session, problems: [] }, "variables");
  check("empty session starts at position 1", plan.kind === "append" && plan.firstPosition === 1);
}
{
  // Positions with gaps: continue after the highest one.
  const plan = planTopicSwitch(
    {
      ...session,
      problems: [
        { problemId: "a", topicId: "loops", position: 1 },
        { problemId: "b", topicId: "loops", position: 7 },
      ],
    },
    "variables",
  );
  check("positions continue after the highest one", plan.kind === "append" && plan.firstPosition === 8);
}

// --- appendablePicks -----------------------------------------------------------------
{
  const picks = [
    { problemId: "conditionals-even-odd", reason: "r1" },
    { problemId: "loops-sum-to-n", reason: "already there" },
    { problemId: "conditionals-max", reason: "r2" },
    { problemId: "conditionals-even-odd", reason: "repeated" },
  ];
  const kept = appendablePicks(picks, ["loops-sum-to-n"]);
  check(
    "drops picks already in the session and repeated ids, keeps order",
    JSON.stringify(kept.map((p) => p.problemId)) === JSON.stringify(["conditionals-even-odd", "conditionals-max"]),
    JSON.stringify(kept),
  );
  check("keeps the reason of the first occurrence", kept[0].reason === "r1");
}
check("no picks gives no rows", appendablePicks([], ["x"]).length === 0);

console.log(failures ? `\n${failures} check(s) failed.` : "\nAll topic switch checks passed.");
process.exit(failures ? 1 : 0);
