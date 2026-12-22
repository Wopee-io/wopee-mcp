// Run with: node --test src/tools/wopee_wait_for_analysis/logic.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";

import { waitForAnalysis, type AnalysisRun } from "./logic.ts";
import { formatAnalysisWait } from "./format.ts";
import { describeCrawlOutcome } from "../shared/crawlOutcome.ts";
import type { AnalysisSuite } from "../shared/types.ts";

const UUID = "11111111-2222-3333-4444-555555555555";
const SECTIONS = ["appContext", "generalUserStories", "userStories", "testCases"];

/** An analysis whose sections have these statuses, in the order they are generated. */
function suite(running: string, statuses: string[], over: Record<string, unknown> = {}): AnalysisSuite {
  return {
    uuid: UUID,
    suiteType: "ANALYSIS",
    analysisIdentifier: "A001",
    executionStatus: "FINISHED",
    suiteRunningStatus: running,
    agentReportStatus: "PASSED",
    generatedAnalysisDataState: Object.fromEntries(
      SECTIONS.map((name, i) => [name, { status: statuses[i], isGenerated: statuses[i] === "FINISHED", reason: null }]),
    ),
    ...over,
  } as unknown as AnalysisSuite;
}

const DONE = suite("FINISHED", ["FINISHED", "FINISHED", "FINISHED", "FINISHED"]);
const CRAWLING = suite("IN_PROGRESS", ["IN_QUEUE", "NOT_STARTED", "NOT_STARTED", "NOT_STARTED"]);

const row = (uuid: string, userStoryId: string, createdAt: string, over: Partial<AnalysisRun> = {}): AnalysisRun => ({
  uuid,
  userStoryId,
  testCaseId: userStoryId === "__cockpit__" ? "__cockpit__" : "TC001",
  executionStatus: "IN_PROGRESS",
  createdAt,
  ...over,
});

/** A clock that only moves when the code sleeps; `suites` play back in order, the last one repeats. */
async function wait(suites: (AnalysisSuite | undefined)[], runs: AnalysisRun[] | null = [], timeoutMs = 900_000) {
  let t = 0;
  let i = 0;
  const messages: string[] = [];
  const outcome = await waitForAnalysis(
    { timeoutMs, intervalMs: 10_000 },
    {
      fetchSuite: async () => suites[Math.min(i++, suites.length - 1)],
      fetchRuns: async () => runs,
      crawlOutcome: describeCrawlOutcome,
      now: () => t,
      sleep: async (ms) => void (t += ms),
      cancelled: () => false,
      onWaiting: (_, message) => messages.push(message),
    },
  );
  return { outcome, messages };
}

test("waits through the crawl and the generation, and lists the runs this crawl started", async () => {
  const { outcome, messages } = await wait(
    [CRAWLING, suite("FINISHED", ["FINISHED", "FINISHED", "IN_PROGRESS", "NOT_STARTED"]), DONE],
    [
      row("old", "US001", "2026-12-01T10:00:00Z"),
      row("crawl", "__cockpit__", "2026-12-02T10:00:00Z"),
      row("new", "US002", "2026-12-02T10:05:00Z", { executionStatus: "IN_QUEUE" }),
    ],
  );
  assert.equal(outcome.kind, "finished");
  assert.equal(outcome.waitedMs, 20_000);
  assert.deepEqual(messages, ["The agent is exploring the app", "Writing user stories and test cases"]);
  const text = formatAnalysisWait(outcome, { suiteUuid: UUID });
  assert.match(text, /Analysis A001 finished \(waited 20 s\)/);
  assert.match(text, /executedTestCaseUuids \["new"\]/);
});

test("a moment with nothing queued between two sections is not the end", async () => {
  const gap = suite("FINISHED", ["FINISHED", "FINISHED", "NOT_STARTED", "NOT_STARTED"]);
  const { outcome } = await wait([gap, suite("FINISHED", ["FINISHED", "FINISHED", "IN_PROGRESS", "NOT_STARTED"]), gap, DONE]);
  assert.equal(outcome.kind, "finished");
  assert.equal(outcome.waitedMs, 30_000);
});

test("a failed crawl ends the wait, even with a section left in the queue, and says how to rerun", async () => {
  const failed = suite("FINISHED", ["IN_QUEUE", "NOT_STARTED", "NOT_STARTED", "NOT_STARTED"], {
    executionStatus: "FAILED",
    agentReportStatus: "FAILED",
  });
  const { outcome } = await wait([CRAWLING, failed]);
  assert.equal(outcome.kind, "finished");
  const text = formatAnalysisWait(outcome, { suiteUuid: UUID, crawlOutcome: describeCrawlOutcome(failed) });
  assert.match(text, /crawl run failed/i);
  assert.match(text, /No test cases were generated/);
});

test("returns at once when the latest crawl waits for a person", async () => {
  const { outcome } = await wait(
    [CRAWLING],
    [
      row("first", "__cockpit__", "2026-12-01T10:00:00Z", { controlState: "FINISHED" }),
      row("rerun", "__cockpit__", "2026-12-02T10:00:00Z", { controlState: "AWAITING_HUMAN" }),
    ],
  );
  assert.equal(outcome.kind, "needsPerson");
  assert.equal(outcome.waitedMs, 0);
  const text = formatAnalysisWait(outcome, { suiteUuid: UUID, commanderUrl: "https://cmd.example/a" });
  assert.match(text, /^PAUSED/);
  assert.match(text, /https:\/\/cmd\.example\/a/);
});

test("says still running at the timeout, also when the run rows cannot be read", async () => {
  const { outcome } = await wait([CRAWLING], null, 25_000);
  assert.equal(outcome.kind, "running");
  assert.equal(outcome.waitedMs, 25_000);
  assert.match(formatAnalysisWait(outcome, { suiteUuid: UUID }), /Still running after 25 s: analysis A001/);
});

test("an analysis the project does not have is not waited for", async () => {
  const { outcome } = await wait([undefined]);
  assert.equal(outcome.kind, "missing");
  assert.equal(outcome.waitedMs, 0);
});
