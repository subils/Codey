/**
 * Topic switch test: `npm run test:topic-switch`.
 * Checks the pure rules of lib/teacher/topic-switch.ts: when a session can
 * change topic, where the new problems start and which picks are stored.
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

const loops: SwitchableSession = {
  status: "active",
  topicId: "loops",
  problems: [
    { problemId: "loops-sum-to-n", position: 0 },
    { problemId: "loops-countdown", position: 1 },
    { problemId: "loops-factorial", position: 2 },
  ],
};

// --- planTopicSwitch -----------------------------------------------------------------
{
  const plan = planTopicSwitch(loops, "conditionals");
  check("active session can switch to another topic", plan.ok);
  if (plan.ok) {
    check("new problems start after the last position", plan.firstPosition === 3, `got ${plan.firstPosition}`);
    check(
      "problems already in the session are excluded",
      JSON.stringify(plan.alreadyInSession) === JSON.stringify(["loops-sum-to-n", "loops-countdown", "loops-factorial"]),
    );
  }
}
{
  const plan = planTopicSwitch(loops, "loops");
  check("same topic is rejected with 409", !plan.ok && plan.status === 409);
}
{
  const plan = planTopicSwitch({ ...loops, status: "closed" }, "variables");
  check("closed session is rejected with 409", !plan.ok && plan.status === 409);
}
{
  const plan = planTopicSwitch({ ...loops, problems: [] }, "variables");
  check("empty session starts at position 0", plan.ok && plan.firstPosition === 0);
}
{
  // Positions with gaps (e.g. after a previous switch): continue after the max.
  const plan = planTopicSwitch(
    { ...loops, problems: [{ problemId: "a", position: 0 }, { problemId: "b", position: 7 }] },
    "variables",
  );
  check("positions continue after the highest one", plan.ok && plan.firstPosition === 8);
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
