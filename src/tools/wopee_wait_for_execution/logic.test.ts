// Run with: node --test src/tools/wopee_wait_for_execution/logic.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";

import { waitForRuns, type RunState } from "./logic.ts";

/** A clock that only moves when the code sleeps, and a fetch that plays back `reads` in order. */
function fake(reads: RunState[][]) {
  let t = 0;
  let i = 0;
  const slept: number[] = [];
  return {
    slept,
    deps: {
      fetchRuns: async () => reads[Math.min(i++, reads.length - 1)],
      now: () => t,
      sleep: async (ms: number) => {
        slept.push(ms);
        t += ms;
      },
      cancelled: () => false,
    },
  };
}

const run = (uuid: string, executionStatus: string): RunState => ({
  uuid,
  executionStatus,
});

test("returns the verdicts as soon as every watched run has finished", async () => {
  const { deps, slept } = fake([
    [run("a", "IN_PROGRESS"), run("b", "IN_PROGRESS")],
    [run("a", "FINISHED"), run("b", "IN_PROGRESS")],
    [run("a", "FINISHED"), run("b", "FAILED")],
  ]);
  const out = await waitForRuns(
    { uuids: ["a", "b"], timeoutMs: 50_000, intervalMs: 10_000 },
    deps,
  );
  assert.equal(out.kind, "finished");
  assert.deepEqual(slept, [10_000, 10_000]);
});

test("says still running at the timeout, without sleeping past it", async () => {
  const { deps, slept } = fake([[run("a", "IN_PROGRESS")]]);
  const out = await waitForRuns(
    { uuids: ["a"], timeoutMs: 25_000, intervalMs: 10_000 },
    deps,
  );
  assert.equal(out.kind, "running");
  assert.deepEqual(slept, [10_000, 10_000, 5_000]);
  assert.equal(out.waitedMs, 25_000);
});

test("without uuids, follows the runs in progress at the first read, even after they finish", async () => {
  const { deps } = fake([
    [run("old", "FINISHED"), run("new", "IN_PROGRESS")],
    [run("old", "FINISHED"), run("new", "FINISHED")],
  ]);
  const out = await waitForRuns(
    { timeoutMs: 50_000, intervalMs: 10_000 },
    deps,
  );
  assert.equal(out.kind, "finished");
  assert.deepEqual(out.kind === "finished" && out.runs.map((r) => r.uuid), [
    "new",
  ]);
});

test("reports nothing to wait for when no run matches", async () => {
  const { deps } = fake([[run("a", "FINISHED")]]);
  assert.equal(
    (
      await waitForRuns(
        { uuids: ["zzz"], timeoutMs: 50_000, intervalMs: 10_000 },
        deps,
      )
    ).kind,
    "none",
  );
  assert.equal(
    (
      await waitForRuns(
        { timeoutMs: 50_000, intervalMs: 10_000 },
        fake([[run("a", "FINISHED")]]).deps,
      )
    ).kind,
    "none",
  );
});

test("stops waiting when the client cancels the call", async () => {
  const { deps, slept } = fake([[run("a", "IN_PROGRESS")]]);
  const out = await waitForRuns(
    { uuids: ["a"], timeoutMs: 50_000, intervalMs: 10_000 },
    { ...deps, cancelled: () => true },
  );
  assert.equal(out.kind, "running");
  assert.deepEqual(slept, []);
});

test("keeps waiting while a run is still queued", async () => {
  const { deps, slept } = fake([
    [run("a", "IN_PROGRESS"), run("b", "IN_QUEUE")],
    [run("a", "FINISHED"), run("b", "IN_QUEUE")],
    [run("a", "FINISHED"), run("b", "IN_PROGRESS")],
    [run("a", "FINISHED"), run("b", "FINISHED")],
  ]);
  const out = await waitForRuns(
    { uuids: ["a", "b"], timeoutMs: 60_000, intervalMs: 10_000 },
    deps,
  );
  assert.equal(out.kind, "finished");
  assert.deepEqual(slept, [10_000, 10_000, 10_000]);
});

test("says still running when the time is up and a run is still queued", async () => {
  const { deps } = fake([[run("a", "FINISHED"), run("b", "IN_QUEUE")]]);
  const out = await waitForRuns(
    { uuids: ["a", "b"], timeoutMs: 20_000, intervalMs: 10_000 },
    deps,
  );
  assert.equal(out.kind, "running");
});

test("without uuids, follows queued runs too", async () => {
  const { deps } = fake([
    [run("a", "IN_QUEUE"), run("old", "FINISHED")],
    [run("a", "FINISHED"), run("old", "FINISHED")],
  ]);
  const out = await waitForRuns(
    { timeoutMs: 60_000, intervalMs: 10_000 },
    deps,
  );
  assert.equal(out.kind, "finished");
  assert.deepEqual(out.kind === "finished" && out.runs.map((r) => r.uuid), [
    "a",
  ]);
});
