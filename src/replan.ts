import { chooseBestPlan } from "./planner";
import { validatePlan } from "./validator";
import type { Plan, PlannerInput, PlannerOutput } from "./types";

export function planAll({ legs, proposals, updates }: PlannerInput): PlannerOutput {
  const timetable = new Map(legs.map(leg => [leg.id, { ...leg }]));
  const plans: Plan[] = [];

  function record(snapshot: string): void {
    const plan = chooseBestPlan(snapshot, timetable, proposals);
    const result = validatePlan(plan, snapshot, timetable, proposals);
    if (!result.valid) {
      throw new Error(`Invalid plan for ${snapshot}: ${result.errors.join(", ")}`);
    }
    plans.push(plan);
  }

  record("base");
  for (const { name, leg, depart, arrive } of updates) {
    const current = timetable.get(leg);
    if (!current) throw new Error(`Unknown leg ${leg} in update ${name}`);
    timetable.set(leg, { ...current, depart, arrive });
    record(name);
  }
  return { plans };
}
