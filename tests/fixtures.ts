import { readFileSync } from "node:fs";
import type { Leg, PlannerInput } from "../src/types";

export const examplePath = "examples/example-input.json";
export function example(): PlannerInput {
  return JSON.parse(readFileSync(examplePath, "utf8"));
}

export function leg(id: string, depart: number, arrive: number, route = "AA"): Leg {
  return { id, depart, arrive, origin: route[0], destination: route[1] };
}

export function index(legs: Leg[]) {
  return new Map(legs.map(item => [item.id, item]));
}

export const expected = {
  plans: [
    { snapshot: "base", selected: ["P1", "P4"], uncovered: [], status: "COMPLETE" },
    { snapshot: "delay-L3", selected: ["P2", "P4"], uncovered: ["L3"], status: "PARTIAL" }
  ]
};
