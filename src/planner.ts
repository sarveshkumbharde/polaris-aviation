import { evaluateDuty } from "./duty";
import type { Plan, Proposals, Timetable } from "./types";

interface Duty {
  id: string;
  legs: string[];
  waiting: number;
}

interface Selection {
  selected: string[];
  covered: Set<string>;
  waiting: number;
}

function isBetter(candidate: Selection, best: Selection): boolean {
  if (candidate.covered.size !== best.covered.size) {
    return candidate.covered.size > best.covered.size;
  }
  if (candidate.selected.length !== best.selected.length) {
    return candidate.selected.length < best.selected.length;
  }
  return candidate.waiting < best.waiting;
}

export function chooseBestPlan(
  snapshot: string,
  timetable: Timetable,
  proposals: Proposals
): Plan {
  const legal: Duty[] = [];
  for (const [id, legs] of Object.entries(proposals)) {
    const result = evaluateDuty(legs, timetable);
    if (result.legal) legal.push({ id, legs, waiting: result.waiting });
  }

  let best: Selection = { selected: [], covered: new Set(), waiting: 0 };
  for (let i = 0; i < legal.length; i++) {
    const first = legal[i];
    const covered = new Set(first.legs);
    const single = { selected: [first.id], covered, waiting: first.waiting };
    if (isBetter(single, best)) best = single;

    for (let j = i + 1; j < legal.length; j++) {
      const second = legal[j];
      if (second.legs.some(id => covered.has(id))) continue;
      const pair = {
        selected: [first.id, second.id],
        covered: new Set([...first.legs, ...second.legs]),
        waiting: first.waiting + second.waiting
      };
      if (isBetter(pair, best)) best = pair;
    }
  }

  const uncovered = [...timetable.keys()].filter(id => !best.covered.has(id));
  return {
    snapshot,
    selected: best.selected,
    uncovered,
    status: uncovered.length === 0 ? "COMPLETE" : "PARTIAL"
  };
}
