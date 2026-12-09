// Tests for main.ts — run with: node --test test.mjs
//
// Lesson #303 (BTC Dec 7 entry): the price was nearly exact ($45,423 vs the
// champion's $45,425) but the program failed its tests, so the judges never
// saw the number. These tests pin the two things that matter: the program
// runs clean, and it reproduces the exact predicted number on repeated runs.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const EXPECTED =
  "SOL's lowest over the next 24h: $58.38, 50% retracement of the Dec 5 low " +
  "$53.95 to Dec 7 high $62.80 bounce; the bounce stalled at the crash's " +
  "38.2% level $61.48.";

function runMain(outDir) {
  const r = spawnSync(process.execPath, ["main.ts"], {
    cwd: import.meta.dirname,
    env: { ...process.env, MAKEFUN_OUTPUT_DIR: outDir },
    encoding: "utf8",
  });
  assert.equal(r.status, 0, `main.ts exited ${r.status}: ${r.stderr}`);
  return readFileSync(join(outDir, "entry.txt"), "utf8");
}

test("entry.txt matches the pinned prediction exactly", () => {
  const out = mkdtempSync(join(tmpdir(), "sol-low-a-"));
  const text = runMain(out);
  assert.equal(text, EXPECTED);
});

test("gate: 1-180 chars, one line, non-whitespace, names the price", () => {
  const out = mkdtempSync(join(tmpdir(), "sol-low-b-"));
  const text = runMain(out);
  assert.ok(text.length >= 1 && text.length <= 180, `length ${text.length}`);
  assert.ok(!text.includes("\n"), "must be a single line");
  assert.ok(/\S/.test(text), "must not be only whitespace");
  assert.ok(text.includes("$58.38"), "must name the predicted low");
});

test("two runs are byte-identical (deterministic)", () => {
  const outA = mkdtempSync(join(tmpdir(), "sol-low-c-"));
  const outB = mkdtempSync(join(tmpdir(), "sol-low-d-"));
  runMain(outA);
  runMain(outB);
  const a = readFileSync(join(outA, "entry.txt"));
  const b = readFileSync(join(outB, "entry.txt"));
  assert.ok(a.equals(b), "two runs must produce byte-identical entry.txt");
});

test("self-contained: main.ts alone reproduces the number", () => {
  const dir = mkdtempSync(join(tmpdir(), "sol-low-clean-"));
  copyFileSync(join(import.meta.dirname, "main.ts"), join(dir, "main.ts"));
  const out = mkdtempSync(join(tmpdir(), "sol-low-e-"));
  const r = spawnSync(process.execPath, ["main.ts"], {
    cwd: dir,
    env: { ...process.env, MAKEFUN_OUTPUT_DIR: out },
    encoding: "utf8",
  });
  assert.equal(r.status, 0, `clean-copy run exited ${r.status}: ${r.stderr}`);
  assert.equal(readFileSync(join(out, "entry.txt"), "utf8"), EXPECTED);
});
