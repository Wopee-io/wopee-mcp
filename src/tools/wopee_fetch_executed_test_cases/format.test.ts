// Run with: npm test (it imports build/, which `pretest` builds): the formatter imports the
// shared verdict-gate parser at runtime, which `node --test` cannot resolve from the .ts sources.
import { test } from "node:test";
import assert from "node:assert/strict";

import type {
  ExecutedTestCase,
  FetchExecutedTestCasesResponse,
} from "../shared/types.ts";

const { formatExecutedTestCases } =
  (await import("../../../build/tools/wopee_fetch_executed_test_cases/format.js")) as typeof import("./format.ts");

const FULL_REPORT =
  "Test Summary: Navigated to KAYAK, accepted the cookie consent dialog. ".repeat(
    10,
  );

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
    agentReport: FULL_REPORT,
    agentReportStatus: "PASSED",
    codeReport: null,
    codeReportStatus: null,
    integrityFlagged: true,
    verdictIntegrity: JSON.stringify({
      shadowVerdict: "FAILED",
      gates: [
        {
          gate: "fabrication",
          evidence: "step 4 claims a price the page never showed",
        },
      ],
    }),
    createdAt: "2026-12-01T10:00:00Z",
    updatedAt: "2026-12-01T10:03:00Z",
    ...over,
  }) as ExecutedTestCase;

const groups = (): FetchExecutedTestCasesResponse[] => [
  {
    userStoryId: "US001",
    executedTestCases: [
      run(),
      run({ uuid: "run-2222", testCaseId: "TC002", integrityFlagged: false }),
    ],
  },
  {
    userStoryId: "US002",
    executedTestCases: [run({ uuid: "run-3333", userStoryId: "US002" })],
  },
];

test("executedTestCaseUuid keeps only that run, with its full report", () => {
  const out = formatExecutedTestCases(groups(), {
    suiteUuid: "analysis-suite-1",
    executedTestCaseUuid: "run-1111",
  });
  const parsed = JSON.parse(out);

  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].userStoryId, "US001");
  assert.equal(parsed[0].executedTestCases.length, 1);
  assert.equal(parsed[0].executedTestCases[0].uuid, "run-1111");
  assert.equal(parsed[0].executedTestCases[0].agentReport, FULL_REPORT);
});

test("without a run filter, every run comes back", () => {
  const parsed = JSON.parse(
    formatExecutedTestCases(groups(), { suiteUuid: "analysis-suite-1" }),
  );

  assert.deepEqual(
    parsed.flatMap((g: FetchExecutedTestCasesResponse) =>
      g.executedTestCases.map((e) => e.uuid),
    ),
    ["run-1111", "run-2222", "run-3333"],
  );
});

test("the gate result is readable, not a JSON string, and names why it disagreed", () => {
  const parsed = JSON.parse(
    formatExecutedTestCases(groups(), { suiteUuid: "analysis-suite-1" }),
  );
  const [flagged, agreed] = parsed[0].executedTestCases;

  assert.deepEqual(flagged.verdictIntegrity, {
    shadowVerdict: "FAILED",
    gates: [
      {
        gate: "fabrication",
        evidence: "step 4 claims a price the page never showed",
      },
    ],
  });
  assert.equal(flagged.integrityFlagged, true);
  assert.equal(agreed.integrityFlagged, false);
});

test("an unknown run says so and explains which suite UUID is meant", () => {
  const out = formatExecutedTestCases(groups(), {
    suiteUuid: "analysis-suite-1",
    executedTestCaseUuid: "nope",
  });

  assert.match(
    out,
    /No run with executedTestCaseUuid nope in analysis suite analysis-suite-1/,
  );
  assert.match(out, /analysisSuiteUuid/);
});

test("an empty result explains that the run's own suite UUID is not accepted", () => {
  const out = formatExecutedTestCases([], { suiteUuid: "b4819ca0-run-suite" });

  assert.match(
    out,
    /No executed test cases found for analysis suite b4819ca0-run-suite/,
  );
  assert.match(out, /analysisSuiteUuid/);
});

test("an empty result names the analysis identifier it was scoped to", () => {
  const out = formatExecutedTestCases([], {
    suiteUuid: "analysis-suite-1",
    analysisIdentifier: "A002",
  });

  assert.match(
    out,
    /No executed test cases found for analysis suite analysis-suite-1 \(A002\)/,
  );
});
