import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { average, compare, topics } from "../src/analytics.ts";
const rows = JSON.parse(
  readFileSync(new URL("../public/atlas.json", import.meta.url)),
);
test("every review has a unique ID, known topic and finite map position", () => {
  assert.equal(new Set(rows.map((r) => r.id)).size, rows.length);
  assert.ok(
    rows.every(
      (r) =>
        topics.includes(r.topic) &&
        Number.isFinite(r.x) &&
        Number.isFinite(r.y),
    ),
  );
});
test("topic contributions reconcile to the monthly difference", () => {
  for (const month of [2, 3, 4]) {
    const period = (n) => rows.filter((r) => Number(r.date.slice(5, 7)) === n);
    const current = period(month),
      previous = period(month - 1);
    assert.ok(
      Math.abs(
        compare(current, previous).reduce((s, d) => s + d.change, 0) -
          (average(current) - average(previous)),
      ) < 1e-10,
    );
  }
});
