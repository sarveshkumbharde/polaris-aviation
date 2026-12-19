import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { planAll } from "./replan";
import type { PlannerInput } from "./types";

try {
  const pathArgument = process.argv[2];
  if (!pathArgument) throw new Error("Usage: node dist/src/cli.js <input.json>");
  const path = resolve(process.cwd(), pathArgument);
  const json = readFileSync(path, "utf8").replace(/^\uFEFF/, "");
  const input: PlannerInput = JSON.parse(json);
  console.log(JSON.stringify(planAll(input), null, 2));
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
