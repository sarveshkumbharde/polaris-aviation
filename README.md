# Plan a day with two crews

This TypeScript CLI selects up to two supplied duties for a day of flights. It returns a plan for the original timetable and a new plan after each time change.

## Run

Use Node.js 22.15+ on the 22.x line or Node.js 24, with npm 10 or later. Tested on Windows with Node.js 22.15.0 and npm 10.9.2. From the project root run

```sh
npm ci
npm run build
npm start -- examples/example-input.json
npm test
```

Tests rebuild the project and run with Node's test runner. After installation, builds, tests and planning work offline. For JSON-only stdout use

```sh
node dist/src/cli.js examples/example-input.json
```

The CLI reads a UTF-8 path relative to the current working directory. Missing arguments, file errors and invalid JSON produce a diagnostic on stderr and a nonzero exit code.

## Input and output

[Example input](examples/example-input.json) is reconstructed from the worked example in AGENTS.md. The original PDF and companion JSON were absent. The field names below are provisional and need verification against the employer's files.

The planner assumes well-formed input with all three fields present, even when empty.

| Field | JSON format |
| --- | --- |
| `legs` | Array of 0–10 objects with unique string `id`, string `origin` and `destination`, and integer `depart` and `arrive` in minutes from midnight on one day. Departure precedes arrival. |
| `proposals` | Object mapping 0–12 duty IDs to ordered arrays of 1–3 distinct known leg IDs. |
| `updates` | Array of 0–5 objects with unique string `name` other than `base`, known leg ID `leg`, and replacement integer `depart` and `arrive`. Changes accumulate in array order. |

The output contains one plan per snapshot, starting with `base`. Each plan lists selected duty IDs and all uncovered leg IDs. An empty uncovered list means `COMPLETE`, including on an empty day. The reconstructed example produces

```json
{
  "plans": [
    {"snapshot":"base","selected":["P1","P4"],"uncovered":[],"status":"COMPLETE"},
    {"snapshot":"delay-L3","selected":["P2","P4"],"uncovered":["L3"],"status":"PARTIAL"}
  ]
}
```

After the delay, P1 spans 95 minutes. P3 with P4 is equally optimal and would leave L1 uncovered.

## How it works

- `src/types.ts` defines the contract. `src/cli.ts` reads the file and prints the result.
- `src/duty.ts` checks legs in proposal order. Adjacent stations must match and each connection must allow at least 15 minutes. First departure to last arrival must span at most 90 minutes, including for a singleton. Only gaps within a duty count as waiting.
- `src/planner.ts` considers the empty selection, each legal duty and every unordered pair with no shared leg. Each crew can start anywhere and fly one duty, so concurrent duties are allowed. It maximizes covered legs, then minimizes crews, then minimizes total waiting. Exact ties keep the first selection encountered in JavaScript object entry order, trying each duty alone before pairing it with later duties.
- `src/replan.ts` exports `planAll(input)`. It copies the timetable, replaces both times for each update and rechecks all proposals at every snapshot. Each plan must pass validation before being recorded. The CLI waits for all plans before writing output.

With two crews every possible selection has size zero, one or two. For D proposals that gives at most `1 + D + D(D-1)/2` candidates, or 79 at the limit. Duties have at most three legs, so checking a pair takes constant time assuming ordinary Map and Set lookups. For L legs and U updates the total time is `O((U+1)(L+D²))`, including coverage reporting and validation.

## Validate a plan independently

After building, run this CommonJS example in Node from the project root. Supply the timetable **after** applying all changes through the expected snapshot.

```js
const { validatePlan } = require("./dist/src/validator.js");
const { legs, proposals } = require("./examples/example-input.json");
const timetable = new Map(legs.map(leg => [leg.id, leg]));
const plan = {
  snapshot: "base", selected: ["P1", "P4"], uncovered: [], status: "COMPLETE"
};
console.log(validatePlan(plan, "base", timetable, proposals));
// { valid: true, errors: [] }
```

`src/validator.ts` checks the label, field types, crew limit, duty legality, duplicate assignments, exact uncovered set and status. It reconstructs coverage independently and accepts feasible suboptimal plans. Array order does not matter for reported selections or uncovered legs.

## Pending before submission

Verify the original assignment and input schema. The candidate must independently write DECISIONS.md and supply their own changed-time example for the required regression test. That test is pending.
