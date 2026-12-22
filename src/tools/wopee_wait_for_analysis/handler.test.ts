// The built tool against a stand-in api. Run with: npm test (`pretest` builds build/).
import { test } from "node:test";
import assert from "node:assert/strict";

const UUID = "11111111-2222-3333-4444-555555555555";
const section = (status: string) => ({ uuid: "g", status, isGenerated: status === "FINISHED", reason: null });
const suite = (running: string, status: string) => ({
  uuid: UUID,
  suiteType: "ANALYSIS",
  executionStatus: "FINISHED",
  analysisIdentifier: "A001",
  suiteRunningStatus: running,
  agentReportStatus: "PASSED",
  generatedAnalysisDataState: Object.fromEntries(
    ["appContext", "generalUserStories", "userStories", "testCases"].map((name) => [name, section(status)]),
  ),
});

/** Calls the tool with an api that answers each query by its name. */
async function wait(answers: Record<string, object>): Promise<string> {
  process.env.WOPEE_API_KEY = "key";
  process.env.WOPEE_PROJECT_UUID = "project";
  const { wopeeWaitForAnalysis } = await import("../../../build/tools/wopee_wait_for_analysis/index.js");
  const realFetch = globalThis.fetch;
  globalThis.fetch = (async (_url: unknown, init: { body: string }) => {
    const name = /query (\w+)/.exec(JSON.parse(init.body).query)?.[1] ?? "";
    return Response.json({ data: answers[name] });
  }) as typeof fetch;
  try {
    return (await wopeeWaitForAnalysis.handler({ suiteUuid: UUID })).content[0].text;
  } finally {
    globalThis.fetch = realFetch;
  }
}

test("a finished analysis returns its result at once", async () => {
  const text = await wait({
    FetchAnalysisSuites: { fetchAnalysisSuites: [suite("FINISHED", "FINISHED")] },
    FetchAnalysisRuns: { fetchExecutedTestCases: [] },
  });
  assert.match(text, /Analysis A001 finished/);
  assert.match(text, /Test cases are ready/);
});

test("a crawl that waits for a person links to it in Commander", async () => {
  const crawl = {
    uuid: "crawl-1",
    userStoryId: "__cockpit__",
    testCaseId: "__cockpit__",
    executionStatus: "IN_PROGRESS",
    controlState: "AWAITING_HUMAN",
    createdAt: "2026-12-02T10:00:00Z",
  };
  const text = await wait({
    FetchAnalysisSuites: { fetchAnalysisSuites: [suite("IN_PROGRESS", "NOT_STARTED")] },
    FetchAnalysisRuns: { fetchExecutedTestCases: [{ executedTestCases: [crawl] }] },
    SetupCheck: { setupCheck: { commanderUrl: "https://cmd.example/tests?projectId=project" } },
  });
  assert.match(text, /^PAUSED/);
  assert.ok(text.includes(`https://cmd.example/tests?projectId=project&tab=ANALYSIS&analysisId=${UUID}&cockpit=crawl-1`));
});
