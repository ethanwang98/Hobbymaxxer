import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { Hobby, load, pickHobby } from "./hobbies";

const NOW = 1_700_000_000_000;
const H = 3_600_000;
const hobby = (name: string, priority: number, lastSuggested: number | null): Hobby => ({
  name,
  priority,
  addedAt: 0,
  lastSuggested,
});

test("empty list returns null", () => {
  assert.equal(pickHobby([], NOW, () => 0), null);
});

test("rand 0 picks first, rand 0.9999 picks last", () => {
  const list = [hobby("a", 3, NOW - H), hobby("b", 3, NOW - H), hobby("c", 3, NOW - H)];
  assert.equal(pickHobby(list, NOW, () => 0)?.name, "a");
  assert.equal(pickHobby(list, NOW, () => 0.9999)?.name, "c");
});

test("staleness is capped at 720h and never-suggested counts as the cap", () => {
  // Equal weights -> rand just below 0.5 picks the first, just above picks the second.
  for (const other of [NOW - 10_000 * H, null]) {
    const list = [hobby("capped", 1, NOW - 720 * H), hobby("other", 1, other)];
    assert.equal(pickHobby(list, NOW, () => 0.4999)?.name, "capped");
    assert.equal(pickHobby(list, NOW, () => 0.5001)?.name, "other");
  }
});

test("stale beats just-suggested at same priority", () => {
  const list = [hobby("fresh", 3, NOW), hobby("stale", 3, NOW - 48 * H)];
  // weights 3 vs 147: everything past 3/150 = 0.02 goes to stale
  assert.equal(pickHobby(list, NOW, () => 0.5)?.name, "stale");
  assert.equal(pickHobby(list, NOW, () => 0.01)?.name, "fresh");
});

test("higher priority beats lower at equal staleness", () => {
  const list = [hobby("low", 1, NOW - 24 * H), hobby("high", 5, NOW - 24 * H)];
  // weights 25 vs 125: everything past 1/6 goes to high
  assert.equal(pickHobby(list, NOW, () => 0.5)?.name, "high");
  assert.equal(pickHobby(list, NOW, () => 0.1)?.name, "low");
});

test("does not mutate its input", () => {
  const list = [hobby("a", 2, null), hobby("b", 4, NOW - H)];
  const before = structuredClone(list);
  pickHobby(list, NOW, () => 0.7);
  assert.deepEqual(list, before);
});

// load/save use a fixed path (<project>/hobbies.json), so save() is not tested to avoid touching user data.
const DATA = path.join(__dirname, "..", "hobbies.json");
test("load() returns {} when hobbies.json is missing (read-only)", { skip: fs.existsSync(DATA) && "real hobbies.json exists" }, () => {
  assert.deepEqual(load(), {});
});
