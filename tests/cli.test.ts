import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { examplePath, expected } from "./fixtures";

function run(...args: string[]) {
  return spawnSync(process.execPath, ["dist/src/cli.js", ...args], { encoding: "utf8" });
}

test("CLI prints just the worked example JSON", () => {
  const result = run(examplePath);
  assert.equal(result.status, 0);
  assert.equal(result.stderr, "");
  assert.deepEqual(JSON.parse(result.stdout), expected);
});

for (const [name, args, message] of [
  ["missing argument", [], /usage/i],
  ["missing file", ["examples/nonexistent.json"], /ENOENT/],
  ["invalid JSON", ["dist/src/cli.js"], /JSON|unexpected/i]
] as const) {
  test(`CLI reports ${name} on stderr`, () => {
    const result = run(...args);
    assert.equal(result.status, 1);
    assert.equal(result.stdout, "");
    assert.match(result.stderr, message);
  });
}
