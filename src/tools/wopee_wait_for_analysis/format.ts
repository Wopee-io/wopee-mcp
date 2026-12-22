// The text wopee_wait_for_analysis returns.
//
// Type-only imports keep this module loadable under `node --test` (strip-only mode).
import type { AnalysisSuite } from "../shared/types.js";
import type { AnalysisWaitOutcome } from "./logic.js";

const seconds = (ms: number) => `${Math.round(ms / 1000)} s`;
const nameOf = (suite: AnalysisSuite) => suite.analysisIdentifier ?? suite.name ?? suite.uuid;

export function formatAnalysisWait(
  outcome: AnalysisWaitOutcome,
  {
    suiteUuid,
    crawlOutcome = null,
    commanderUrl = null,
  }: { suiteUuid: string; crawlOutcome?: string | null; commanderUrl?: string | null },
): string {
  if (outcome.kind === "missing")
    return `No analysis ${suiteUuid} in this project. Pass the Suite UUID that wopee_dispatch_analysis returned, or find it with wopee_fetch_analysis_suites.`;

  const { suite } = outcome;
  if (outcome.kind === "running")
    return `Still running after ${seconds(outcome.waitedMs)}: analysis ${nameOf(suite)}. Call wopee_wait_for_analysis again with the same input to keep waiting. Do not dispatch it again.`;

  if (outcome.kind === "needsPerson")
    return [
      `PAUSED: the crawl of analysis ${nameOf(suite)} waits for a person, usually at a login, a verification code or a CAPTCHA. It stops by itself after about an hour without an answer.`,
      `Tell the user now. They open the live crawl in Commander (${commanderUrl ?? "https://cmd.wopee.io"}), get past that step in the agent's browser and click Resume. Call wopee_wait_for_analysis again once they say it is done.`,
      "If a test account would have been enough, stop this analysis in Commander, set TESTING_USERNAME and TESTING_PASSWORD there and rerun it.",
    ].join("\n");

  const generated = String(suite.generatedAnalysisDataState?.testCases?.status) === "FINISHED";
  const head =
    String(suite.executionStatus) === "STOPPED"
      ? `Analysis ${nameOf(suite)} was stopped by a user`
      : `Analysis ${nameOf(suite)} finished`;
  const lines = [`${head} (waited ${seconds(outcome.waitedMs)}). Suite UUID: ${suite.uuid}`];
  if (crawlOutcome) lines.push(crawlOutcome);
  lines.push(
    generated
      ? "Test cases are ready: read them with wopee_fetch_test_inventory, or wopee_fetch_artifact with type USER_STORIES."
      : "No test cases were generated.",
  );
  if (outcome.runs.length > 0)
    lines.push(
      `Wopee.io started ${outcome.runs.length} of them by itself. For the verdicts call wopee_wait_for_execution with suiteUuid "${suite.uuid}" and executedTestCaseUuids ${JSON.stringify(outcome.runs.map((run) => run.uuid))}:`,
      ...outcome.runs.map(
        (run) => `- ${run.userStoryId}:${run.testCaseId} (${run.uuid}): ${run.executionStatus}`,
      ),
    );
  return lines.join("\n");
}
