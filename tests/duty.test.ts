import { test } from "node:test";
import assert from "node:assert/strict";
import { evaluateDuty } from "../src/duty";
import { example, index, leg } from "./fixtures";

test("15-minute connections and 90-minute span work with shuffled input", () => {
  const { legs, proposals } = example();
  assert.deepEqual(evaluateDuty(proposals.P1, index(legs.reverse())), { legal: true, waiting: 30 });
});

test("sum unequal internal waits only", () => {
  const legs = [leg("a", 50, 60), leg("b", 76, 85), leg("c", 105, 112)];
  assert.deepEqual(evaluateDuty(["a", "b", "c"], index(legs)), { legal: true, waiting: 36 });
});

test("single leg has zero waiting and a 90-minute limit", () => {
  const map = index([leg("a", 10, 100), leg("b", 10, 101)]);
  assert.deepEqual(evaluateDuty(["a"], map), { legal: true, waiting: 0 });
  assert.equal(evaluateDuty(["b"], map).legal, false);
});

for (const [reason, second] of [
  ["14-minute gap", leg("b", 34, 50, "BC")],
  ["overlap", leg("b", 19, 50, "BC")],
  ["different station", leg("b", 35, 50, "XC")],
  ["91-minute span", leg("b", 35, 91, "BC")]
] as const) {
  test(`reject ${reason}`, () => {
    const map = index([leg("a", 0, 20, "AB"), second]);
    assert.equal(evaluateDuty(["a", "b"], map).legal, false);
  });
}

test("do not reorder a reversed proposal", () => {
  const map = index([leg("a", 0, 10), leg("b", 25, 35)]);
  assert.equal(evaluateDuty(["b", "a"], map).legal, false);
});
