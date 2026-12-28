// Run with: npm test (it imports build/, which `pretest` builds): the formatter imports the
// shared verdict-gate parser at runtime, which `node --test` cannot resolve from the .ts sources.
import { test } from "node:test";
import assert from "node:assert/strict";

import type { ExecutedTestCase } from "../shared/types.ts";

const { formatRecentExecutions } =
  (await import("../../../build/tools/wopee_fetch_recent_executions/format.js")) as typeof import("./format.ts");

const LONG_REPORT =
  "Test Summary: Navigated to KAYAK, accepted the cookie consent dialog, opened the flight search, " +
  "entered Prague as origin and London as destination, picked dates two weeks out, searched, and " +
  "verified that the result list shows at least one flight with a price. All six steps passed.";

// The run from the hosted-server check: a PASSED 6-step test whose gate disagreed.
const run = (over: Partial<ExecutedTestCase> = {}): ExecutedTestCase =>
  ({
    uuid: "run-1111",
    projectUuid: "p-1",
    suiteUuid: "b4819ca0-run-suite",
    analysisSuiteUuid: "analysis-suite-1",
    analysisIdentifier: "A001",
    userStoryId: "US001",
    testCaseId: "TC001",
    runName: null,
    executionStatus: "FINISHED",
    agentReport: LONG_REPORT,
    agentReportStatus: "PASSED",
    codeReport: null,
    codeReportStatus: null,
    integrityFlagged: true,
    verdictIntegrity: JSON.stringify({
      shadowVerdict: "FAILED",
      gates: [
        { gate: "evidence-floor", evidence: "no screenshot shows a price" },
      ],
    }),
    createdAt: "2026-12-01T10:00:00Z",
    updatedAt: "2026-12-01T10:03:00Z",
    ...over,
  }) as ExecutedTestCase;

test("names the analysis suite that wopee_fetch_executed_test_cases accepts, not the run's own suite", () => {
  const out = formatRecentExecutions([run()]);

  assert.match(out, /analysisSuiteUuid: analysis-suite-1/);
  assert.match(out, /Analysis suite UUID of most recent: analysis-suite-1/);
  // The run's own suite UUID returns [] from wopee_fetch_executed_test_cases, so it must not be offered.
  assert.equal(out.includes("b4819ca0-run-suite"), false);
});

test("a cut-short report says where the full one is", () => {
  const out = formatRecentExecutions([run()]);

  assert.match(
    out,
    /Report \(first 200 characters\): Test Summary: Navigated to KAYAK/,
  );
  assert.equal(out.includes("All six steps passed."), false);
  assert.match(
    out,
    /wopee_fetch_executed_test_cases with suiteUuid = the run's analysisSuiteUuid, its analysisIdentifier and its executedTestCaseUuid/,
  );
});

test("the report of a test case Strict refused is printed whole, with the reason", () => {
  const out = formatRecentExecutions([
    run({ agentReport: LONG_REPORT, agentReportStatus: "NOT_RUN" as any }),
  ]);

  assert.match(out, /→ NOT_RUN/);
  assert.match(out, /All six steps passed\./);
});

test("a short report is printed whole", () => {
  const out = formatRecentExecutions([run({ agentReport: "Passed." })]);

  assert.match(out, /Report: Passed\./);
});

test("a flagged pass says which gate disagreed and why", () => {
  const out = formatRecentExecutions([run()]);

  assert.match(out, /US001:TC001 \[A001\] → PASSED/);
  assert.match(out, /Verdict gate disagreed \(the gates' verdict: FAILED\):/);
  assert.match(out, /- evidence-floor: no screenshot shows a price/);
});

test("prints the verdict before the execution status", () => {
  const out = formatRecentExecutions([
    run({ agentReportStatus: "INCOMPLETE", executionStatus: "FAILED" as any }),
  ]);

  assert.match(out, /→ INCOMPLETE/);
});

test("a run's links are listed under it, with one note on who can open them", () => {
  const evidence = new Map([
    [
      "run-1111",
      {
        executedTestCaseUuid: "run-1111",
        runUrl: "https://cmd.wopee.io/tests?projectId=p&suiteId=s&tab=RUNS",
        failingStep: null,
        screenshotUrl: "https://api.wopee.io/run-img/run-1111/1.sig.jpg",
        screenshotCaption: "AGENT FINISHED",
        screenshotExpiresAt: "2026-12-20T12:00:00.000Z",
      },
    ],
  ]);
  const out = formatRecentExecutions(
    [run(), run({ uuid: "run-2222" })],
    evidence,
  );

  assert.match(
    out,
    /  runUrl: https:\/\/cmd\.wopee\.io\/tests\?projectId=p&suiteId=s&tab=RUNS\n/,
  );
  assert.match(
    out,
    /  screenshotUrl: https:\/\/api\.wopee\.io\/run-img\/run-1111\/1\.sig\.jpg \(expires 2026-12-20T12:00:00\.000Z\)/,
  );
  assert.equal(out.match(/runUrl: /g)?.length, 1);
  assert.equal(out.match(/signed-in member of the project/g)?.length, 1);
  assert.doesNotMatch(formatRecentExecutions([run()]), /runUrl|screenshotUrl/);
});
