// Run with: node --test src/tools/shared/crawlOutcome.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";

import { describeCrawlOutcome } from "./crawlOutcome.ts";
import type { AnalysisSuite } from "./types.ts";

const section = (status: string, reason: string | null = null) => ({
  uuid: "g",
  isGenerated: status === "FINISHED",
  status,
  reason,
});

function analysis(over: Record<string, unknown> = {}, sections: Record<string, unknown> = {}): AnalysisSuite {
  return {
    uuid: "8e392f1e-028d-4f45-8b4c-2a371fa085d2",
    name: "Analysis - A003",
    suiteType: "ANALYSIS",
    executionStatus: "FINISHED",
    analysisIdentifier: "A003",
    suiteRunningStatus: "FINISHED",
    agentReportStatus: null,
    createdAt: "2026-11-21T10:00:00Z",
    updatedAt: "2026-11-21T10:30:00Z",
    generatedAnalysisDataState: {
      uuid: "s",
      suiteUuid: "8e392f1e-028d-4f45-8b4c-2a371fa085d2",
      appContext: section("NOT_STARTED"),
      generalUserStories: section("NOT_STARTED"),
      userStories: section("NOT_STARTED"),
      testCases: section("NOT_STARTED"),
      reusableTestCases: section("NOT_STARTED"),
      testCaseSteps: [],
      ...sections,
    },
    ...over,
  } as unknown as AnalysisSuite;
}

const REASON = "The crawl reported FAILED: Navigation to https://unreachable.invalid/ failed (ERR_NAME_NOT_RESOLVED)";
const failedSections = {
  appContext: section("FAILED", REASON),
  generalUserStories: section("FAILED", REASON),
  userStories: section("FAILED", REASON),
  testCases: section("FAILED", REASON),
};

test("a FAILED crawl that generated nothing says so, with the reason and the rerun call", () => {
  const out = describeCrawlOutcome(analysis({ agentReportStatus: "FAILED" }, failedSections));
  assert.match(out ?? "", /^Crawl failed, nothing generated\. The crawl reported FAILED: Navigation .*ERR_NAME_NOT_RESOLVED\)\. /);
  assert.match(
    out ?? "",
    /rerun: \{suiteUuid: "8e392f1e-028d-4f45-8b4c-2a371fa085d2", analysisIdentifier: "A003", mode: "FULL"\}/,
  );
});

test("a FAILED crawl with no section reason still says the crawl failed", () => {
  const out = describeCrawlOutcome(analysis({ agentReportStatus: "FAILED" }));
  assert.match(out ?? "", /^Crawl failed, nothing generated\. The crawl reported FAILED\. Fix the cause/);
});

test("a FAILED crawl that generated anyway is a note, not a dead end", () => {
  const out = describeCrawlOutcome(
    analysis(
      { agentReportStatus: "FAILED" },
      { appContext: section("FINISHED"), userStories: section("FINISHED"), testCases: section("FINISHED") },
    ),
  );
  assert.match(out ?? "", /generation went ahead/);
  assert.doesNotMatch(out ?? "", /rerun:/);
});

test("a passed crawl that generated is silent", () => {
  const out = describeCrawlOutcome(
    analysis(
      { agentReportStatus: "PASSED" },
      { appContext: section("FINISHED"), userStories: section("FINISHED"), testCases: section("FINISHED") },
    ),
  );
  assert.equal(out, null);
});

test("an API without the verdict field: a finished crawl with nothing generated is flagged", () => {
  const suite = analysis();
  delete (suite as { agentReportStatus?: unknown }).agentReportStatus;
  assert.match(describeCrawlOutcome(suite) ?? "", /^The crawl finished but nothing was generated.*does not say why.*mode: "FULL"/);
});

test("a skip with a reason passes the reason on", () => {
  const skipped = "Generation skipped: this analysis already has an application description or user flows.";
  const out = describeCrawlOutcome(
    analysis({ agentReportStatus: "PASSED" }, { appContext: section("SKIPPED", skipped) }),
  );
  assert.equal(out, skipped);
});

test("an errored crawl run asks for a rerun, even with a section left queued", () => {
  assert.match(describeCrawlOutcome(analysis({ executionStatus: "FAILED" })) ?? "", /^The crawl run failed, nothing generated\. Read the crawl run in Commander for why, then rerun it/);
  assert.match(
    describeCrawlOutcome(analysis({ executionStatus: "FAILED" }, { appContext: section("IN_QUEUE") })) ?? "",
    /^The crawl run failed, nothing generated\./,
  );
});

test("says nothing while the crawl or generation runs, or for a blank suite", () => {
  assert.equal(describeCrawlOutcome(analysis({ suiteRunningStatus: "IN_PROGRESS", agentReportStatus: "FAILED" })), null);
  assert.equal(describeCrawlOutcome(analysis({ agentReportStatus: "PASSED" }, { appContext: section("IN_PROGRESS") })), null);
  assert.equal(describeCrawlOutcome(analysis({ suiteType: "BLANK", executionStatus: null })), null);
});
