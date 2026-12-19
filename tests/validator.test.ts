import { test } from "node:test";
import assert from "node:assert/strict";
import { validatePlan } from "../src/validator";
import { index, leg } from "./fixtures";

const timetable = index([leg("a", 0, 10), leg("b", 25, 35), leg("c", 50, 60)]);
const proposals = {
  A: ["a"], B: ["b"], C: ["c"], AB: ["a", "b"], BC: ["b", "c"], BA: ["b", "a"]
};
const partial = { snapshot: "base", selected: ["A"], uncovered: ["c", "b"], status: "PARTIAL" };
const complete = { ...partial, selected: ["C", "AB"], uncovered: [], status: "COMPLETE" };

function check(plan: unknown) {
  return validatePlan(plan, "base", timetable, proposals);
}

test("accept reordered complete and suboptimal partial plans", () => {
  for (const plan of [complete, partial, { ...complete, selected: ["AB", "C"] }]) {
    assert.deepEqual(check(plan), { valid: true, errors: [] });
  }
});

for (const [reason, plan] of Object.entries({
  "wrong label": { ...partial, snapshot: "other" },
  "unknown duty": { ...partial, selected: ["constructor"], uncovered: ["a", "b", "c"] },
  "duplicate duty": { ...partial, selected: ["A", "A"] },
  "third crew": { ...complete, selected: ["A", "B", "C"] },
  "shared leg": { ...complete, selected: ["AB", "BC"] },
  "illegal duty": { ...partial, selected: ["BA"], uncovered: ["c"] },
  "missing leg": { ...partial, uncovered: ["b"] },
  "unknown leg": { ...partial, uncovered: ["b", "c", "x"] },
  "duplicate leg": { ...partial, uncovered: ["b", "c", "c"] },
  "covered leg": { ...partial, uncovered: ["a", "b", "c"] },
  "wrong set of same size": { ...partial, uncovered: ["a", "b"] },
  "false completion": { ...partial, status: "COMPLETE" },
  "false partial": { ...complete, status: "PARTIAL" },
  "invalid status": { ...partial, status: "partial" }
})) {
  test(`reject ${reason}`, () => {
    const result = check(plan);
    assert.equal(result.valid, false);
    assert.ok(result.errors.length);
  });
}

test("malformed plans return errors without throwing", () => {
  for (const plan of [null, undefined, false, [], {}, "base", { ...partial, selected: "A" },
    { ...partial, selected: [1] }, { ...partial, uncovered: null },
    { ...partial, uncovered: ["b", {}] }, { ...partial, snapshot: 0 }]) {
    assert.equal(check(plan).valid, false);
  }
});

test("empty timetable requires COMPLETE", () => {
  const empty = { ...complete, selected: [] };
  assert.equal(validatePlan(empty, "base", new Map(), {}).valid, true);
  assert.equal(validatePlan({ ...empty, status: "PARTIAL" }, "base", new Map(), {}).valid, false);
});
