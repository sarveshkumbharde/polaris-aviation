import type { Leg, Timetable } from "./types";

type Evaluation = { legal: true; waiting: number } | { legal: false };

export function evaluateDuty(ids: readonly string[], timetable: Timetable): Evaluation {
  if (
    ids.length < 1 ||
    ids.length > 3 ||
    ids.some(id => typeof id !== "string") ||
    new Set(ids).size !== ids.length
  ) {
    return { legal: false };
  }

  const first = timetable.get(ids[0]);
  if (!first) return { legal: false };

  let previous: Leg = first;
  let waiting = 0;
  for (const id of ids.slice(1)) {
    const next = timetable.get(id);
    if (!next || previous.destination !== next.origin) return { legal: false };

    const gap = next.depart - previous.arrive;
    if (gap < 15) return { legal: false };
    waiting += gap;
    previous = next;
  }

  if (previous.arrive - first.depart > 90) return { legal: false };
  return { legal: true, waiting };
}
