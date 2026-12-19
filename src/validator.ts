import { evaluateDuty } from "./duty";
import type { Proposals, Timetable } from "./types";

function isStringArray(value: unknown): value is string[] {
  if (!Array.isArray(value)) return false;
  for (const item of value) {
    if (typeof item !== "string") return false;
  }
  return true;
}

export function validatePlan(
  proposed: unknown,
  expectedSnapshot: string,
  timetable: Timetable,
  proposals: Proposals
): { valid: boolean; errors: string[] } {
  if (!proposed || typeof proposed !== "object" || Array.isArray(proposed)) {
    return { valid: false, errors: ["Expected a plan object"] };
  }
  const { snapshot, selected, uncovered, status } = proposed as Record<string, unknown>;
  if (!isStringArray(selected) || !isStringArray(uncovered)) {
    return { valid: false, errors: ["selected and uncovered must be string arrays"] };
  }

  const errors: string[] = [];
  if (snapshot !== expectedSnapshot) errors.push(`Expected snapshot ${expectedSnapshot}`);
  if (selected.length > 2) errors.push("At most two duties allowed");
  if (new Set(selected).size !== selected.length) errors.push("Repeated duty");

  const covered = new Set<string>();
  for (const id of selected) {
    if (!Object.hasOwn(proposals, id)) {
      errors.push(`Unknown duty ${id}`);
      continue;
    }
    const legs = proposals[id];
    if (!evaluateDuty(legs, timetable).legal) errors.push(`Illegal duty ${id}`);
    for (const leg of legs) {
      if (covered.has(leg)) errors.push(`Leg ${leg} assigned twice`);
      covered.add(leg);
    }
  }

  const reported = new Set(uncovered);
  if (reported.size !== uncovered.length) errors.push("Duplicate uncovered leg");
  for (const id of reported) {
    if (!timetable.has(id)) errors.push(`Unknown leg ${id}`);
    if (covered.has(id)) errors.push(`Covered leg ${id} listed as uncovered`);
  }
  for (const id of timetable.keys()) {
    if (!covered.has(id) && !reported.has(id)) errors.push(`Missing uncovered leg ${id}`);
  }

  const expectedStatus = covered.size === timetable.size ? "COMPLETE" : "PARTIAL";
  if (status !== expectedStatus) errors.push(`Expected status ${expectedStatus}`);
  return { valid: errors.length === 0, errors };
}
