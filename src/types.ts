export interface Leg {
  id: string;
  origin: string;
  destination: string;
  depart: number;
  arrive: number;
}

export interface FlightUpdate {
  name: string;
  leg: string;
  depart: number;
  arrive: number;
}

export type Timetable = ReadonlyMap<string, Leg>;
export type Proposals = Record<string, string[]>;

export interface PlannerInput {
  legs: Leg[];
  proposals: Proposals;
  updates: FlightUpdate[];
}

export interface Plan {
  snapshot: string;
  selected: string[];
  uncovered: string[];
  status: "COMPLETE" | "PARTIAL";
}

export interface PlannerOutput {
  plans: Plan[];
}
