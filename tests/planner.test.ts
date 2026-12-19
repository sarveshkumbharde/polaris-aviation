import { test } from "node:test";
import assert from "node:assert/strict";
import { planAll } from "../src/replan";
import type { Leg, Proposals } from "../src/types";
import { leg } from "./fixtures";

function base(legs: Leg[], proposals: Proposals) {
  return planAll({ legs, proposals, updates: [] }).plans[0];
}

const chain = [leg("a", 0, 10, "AB"), leg("b", 25, 35, "BC"),
  leg("c", 50, 60, "CD"), leg("d", 75, 85, "DE")];

test("longest first covers only three, two shorter duties cover four", () => {
  const plan = base(chain, { long: ["a", "b", "c"], left: ["a", "b"], right: ["c", "d"] });
  assert.deepEqual(plan.selected, ["left", "right"]);
  assert.equal(plan.status, "COMPLETE");
});

test("more coverage wins despite extra crew and wait", () => {
  const plan = base(chain, { a: ["a"], ab: ["a", "b"], cd: ["c", "d"] });
  assert.deepEqual(plan.selected, ["ab", "cd"]);
});

test("one crew beats two with zero wait for equal coverage", () => {
  const plan = base(chain.slice(0, 2), { a: ["a"], b: ["b"], both: ["a", "b"] });
  assert.deepEqual(plan.selected, ["both"]);
});

test("shared leg blocks pairing, shorter wait wins, unproposed legs remain", () => {
  const plan = base([leg("a", 0, 10), leg("b", 30, 40), leg("c", 25, 35), leg("d", 0, 5)],
    { slow: ["a", "b"], fast: ["a", "c"] });
  assert.deepEqual(plan.selected, ["fast"]);
  assert.deepEqual(plan.uncovered, ["b", "d"]);
});

test("exact ties keep first encountered duty", () => {
  assert.deepEqual(base(chain, { z: ["a"], a: ["a"] }).selected, ["z"]);
});

test("unrelated concurrent routes and prototype-like IDs", () => {
  const plan = base([leg("constructor", 0, 30, "XY"), leg("__proto__", 1, 25, "AB")],
    { ["__proto__"]: ["constructor"], constructor: ["__proto__"] });
  assert.deepEqual(plan.selected, ["__proto__", "constructor"]);
  assert.equal(plan.status, "COMPLETE");
});

test("empty or illegal proposals leave every flight uncovered", () => {
  for (const proposals of [{}, { reversed: ["b", "a"] }] as Proposals[]) {
    assert.deepEqual(base(chain, proposals), {
      snapshot: "base", selected: [], uncovered: ["a", "b", "c", "d"], status: "PARTIAL"
    });
  }
});

test("empty day is complete with only a base snapshot", () => {
  assert.deepEqual(planAll({ legs: [], proposals: {}, updates: [] }), {
    plans: [{ snapshot: "base", selected: [], uncovered: [], status: "COMPLETE" }]
  });
});
