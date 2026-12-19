import { test } from "node:test";
import assert from "node:assert/strict";
import { planAll } from "../src/replan";
import { validatePlan } from "../src/validator";
import { example, expected, index, leg } from "./fixtures";

test("worked example invalidates the old duty even with the new label", () => {
  const input = example();
  const { plans } = planAll(input);
  assert.deepEqual(plans, expected.plans);
  const current = index(input.legs);
  current.set("L3", leg("L3", 70, 95, "CD"));
  const stale = { ...plans[0], snapshot: "delay-L3" };
  const check = validatePlan(stale, "delay-L3", current, input.proposals);
  assert.equal(check.valid, false);
  assert.ok(check.errors.includes("Illegal duty P1"));
});

test("updates accumulate and replace both times, restoring an illegal duty", () => {
  const input = {
    legs: [leg("a", 0, 20), leg("b", 30, 100)],
    proposals: { pair: ["a", "b"] },
    updates: [
      { name: "first", leg: "a", depart: 10, arrive: 15 },
      { name: "second", leg: "b", depart: 31, arrive: 99 },
      { name: "third", leg: "a", depart: 0, arrive: 25 },
      { name: "fourth", leg: "a", depart: 9, arrive: 16 }
    ]
  };
  const original = structuredClone(input);
  const { plans } = planAll(input);
  assert.deepEqual(input, original);
  assert.deepEqual(plans.map(p => p.snapshot), ["base", "first", "second", "third", "fourth"]);
  assert.deepEqual(plans.map(p => p.selected), [[], ["pair"], ["pair"], [], ["pair"]]);
  assert.deepEqual(plans.map(p => p.uncovered), [["a", "b"], [], [], ["a", "b"], []]);
  assert.equal(new Set(plans.map(p => p.selected)).size, 5);
  assert.equal(new Set(plans.map(p => p.uncovered)).size, 5);
});

test("reoptimize waiting even when the previous selection remains feasible", () => {
  const input = {
    legs: [leg("a", 0, 10), leg("b", 30, 40), leg("c", 35, 45)],
    proposals: { ab: ["a", "b"], ac: ["a", "c"] },
    updates: [{ name: "earlier", leg: "c", depart: 25, arrive: 35 }]
  };
  const { plans } = planAll(input);
  assert.deepEqual(plans.map(p => p.selected), [["ab"], ["ac"]]);
});

test("10 legs, 12 legal proposals and 5 updates produce six valid plans", () => {
  const legs = Array.from({ length: 10 }, (_, i) => leg(String(i), 30 * i, 30 * i + 10));
  const proposals = Object.fromEntries(legs.map(l => [l.id, [l.id]]));
  proposals.left = ["0", "1", "2"];
  proposals.right = ["3", "4", "5"];
  const updates = legs.slice(0, 5).map(l => ({
    name: "shift-" + l.id, leg: l.id, depart: l.depart + 1, arrive: l.arrive + 1
  }));
  const { plans } = planAll({ legs, proposals, updates });
  assert.equal(plans.length, 6);
  const current = index(legs);
  for (const [i, plan] of plans.entries()) {
    const update = updates[i - 1];
    if (update) current.set(update.leg, leg(update.leg, update.depart, update.arrive));
    assert.equal(validatePlan(plan, update?.name ?? "base", current, proposals).valid, true);
    assert.deepEqual(plan.selected, ["left", "right"]);
  }
});
