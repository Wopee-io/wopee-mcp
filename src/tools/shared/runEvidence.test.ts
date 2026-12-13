import { test } from "node:test";
import assert from "node:assert/strict";

import {
  EVIDENCE_NOTE,
  MAX_EVIDENCE_RUNS,
  evidenceLines,
  evidenceUuids,
  hasEvidence,
  withEvidence,
  type RunEvidence,
} from "./runEvidence.ts";

const evidence = (over: Partial<RunEvidence> = {}): RunEvidence => ({
  executedTestCaseUuid: "run-1",
  runUrl:
    "https://cmd.wopee.io/tests?projectId=p&suiteId=s&stepId=st&tab=RUNS",
  failingStep: { name: "Total shows 10 [TS002]", source: "EXPECTED_ASSERT" },
  screenshotUrl: "https://api.wopee.io/run-img/run-1/1766000000.sig.jpg",
  screenshotCaption: "Total shows 10 [TS002]",
  screenshotExpiresAt: "2026-12-20T12:00:00.000Z",
  ...over,
});

const byUuid = (...rows: RunEvidence[]) =>
  new Map(rows.map((row) => [row.executedTestCaseUuid, row]));

test("evidenceUuids asks for finished runs first, newest first, and never for more than one call takes", () => {
  const runs = [
    {
      uuid: "running",
      executionStatus: "IN_PROGRESS",
      updatedAt: "2026-12-13T12:00:00Z",
    },
    {
      uuid: "old",
      executionStatus: "FINISHED",
      updatedAt: "2026-12-01T10:00:00Z",
    },
    {
      uuid: "new",
      executionStatus: "FAILED",
      updatedAt: "2026-12-13T10:00:00Z",
    },
    {
      uuid: "new",
      executionStatus: "FAILED",
      updatedAt: "2026-12-13T10:00:00Z",
    },
  ];
  assert.deepEqual(evidenceUuids(runs), ["new", "old", "running"]);

  const many = Array.from({ length: 30 }, (_, i) => ({
    uuid: `run-${String(i).padStart(2, "0")}`,
    executionStatus: "FINISHED",
    updatedAt: `2026-12-${String(i + 1).padStart(2, "0")}T10:00:00Z`,
  }));
  const asked = evidenceUuids(many);
  assert.equal(asked.length, MAX_EVIDENCE_RUNS);
  assert.equal(asked[0], "run-29");
  assert.ok(!asked.includes("run-09"));
});

test("withEvidence adds the links to its run and leaves the other fields alone", () => {
  const run = { uuid: "run-1", agentReportStatus: "FAILED" };
  assert.deepEqual(withEvidence(run, byUuid(evidence())), {
    uuid: "run-1",
    agentReportStatus: "FAILED",
    runUrl:
      "https://cmd.wopee.io/tests?projectId=p&suiteId=s&stepId=st&tab=RUNS",
    failingStep: { name: "Total shows 10 [TS002]", source: "EXPECTED_ASSERT" },
    screenshotUrl: "https://api.wopee.io/run-img/run-1/1766000000.sig.jpg",
    screenshotCaption: "Total shows 10 [TS002]",
    screenshotExpiresAt: "2026-12-20T12:00:00.000Z",
  });
});

test("withEvidence adds nothing the api did not return", () => {
  const run = { uuid: "run-1", agentReportStatus: "PASSED" };
  // No evidence at all: an api without the query, or a run it left out.
  assert.equal(withEvidence(run, new Map()), run);
  // A run still in progress: the link to it, and nothing about a screenshot.
  const linkOnly = evidence({
    failingStep: null,
    screenshotUrl: null,
    screenshotCaption: null,
    screenshotExpiresAt: null,
  });
  assert.deepEqual(Object.keys(withEvidence(run, byUuid(linkOnly))), [
    "uuid",
    "agentReportStatus",
    "runUrl",
  ]);
});

test("evidenceLines gives the same links as text, with the expiry beside the screenshot", () => {
  assert.deepEqual(evidenceLines("run-1", byUuid(evidence())), [
    "runUrl: https://cmd.wopee.io/tests?projectId=p&suiteId=s&stepId=st&tab=RUNS",
    "failingStep: Total shows 10 [TS002]",
    "screenshotUrl: https://api.wopee.io/run-img/run-1/1766000000.sig.jpg (expires 2026-12-20T12:00:00.000Z)",
  ]);
  assert.deepEqual(evidenceLines("run-2", byUuid(evidence())), []);
});

test("the note says who can open each link and that the screenshot link expires", () => {
  assert.match(EVIDENCE_NOTE, /signed-in member of the project/);
  assert.match(EVIDENCE_NOTE, /no login/);
  assert.match(EVIDENCE_NOTE, /1 hour/);
  assert.equal(hasEvidence(["run-2", "run-1"], byUuid(evidence())), true);
  assert.equal(hasEvidence(["run-2"], byUuid(evidence())), false);
});
