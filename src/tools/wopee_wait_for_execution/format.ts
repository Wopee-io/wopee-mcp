// The text wopee_wait_for_execution returns.
import {
  EVIDENCE_NOTE,
  hasEvidence,
  withEvidence,
  type RunEvidenceByUuid,
} from "../shared/runEvidence.js";
import { parseVerdictIntegrity } from "../shared/verdictIntegrity.js";
import { stillRunning, type WaitOutcome } from "./logic.js";

type Run = {
  uuid: string;
  userStoryId: string;
  testCaseId: string;
  executionStatus: string;
  agentReportStatus: string | null;
  verdictIntegrity?: string | null;
};

const seconds = (ms: number) => `${Math.round(ms / 1000)} s`;

export function formatWaitOutcome<T extends Run>(
  outcome: WaitOutcome<T>,
  suiteUuid: string,
  evidence: RunEvidenceByUuid = new Map(),
): string {
  if (outcome.kind === "none")
    return `No run to wait for in analysis suite ${suiteUuid}: none of the given runs is in it, or none is queued or in progress. suiteUuid must be the run's analysisSuiteUuid (wopee_dispatch_agent prints it), not the run's own suiteUuid. Read finished runs with wopee_fetch_executed_test_cases.`;

  const done = outcome.runs.filter((run) => !stillRunning(run));
  if (outcome.kind === "running") {
    const lines = outcome.runs.map(
      (run) =>
        `- ${run.testCaseId} (${run.uuid}): ${run.executionStatus}${run.agentReportStatus ? `, ${run.agentReportStatus}` : ""}`,
    );
    return [
      `Still running after ${seconds(outcome.waitedMs)}: ${done.length} of ${outcome.runs.length} runs finished. Call wopee_wait_for_execution again with the same input to keep waiting, then report the verdicts.`,
      ...lines,
    ].join("\n");
  }

  const runs = outcome.runs.map((run) => ({
    ...withEvidence(run, evidence),
    verdictIntegrity: parseVerdictIntegrity(run.verdictIntegrity),
  }));
  const note = hasEvidence(
    runs.map((run) => run.uuid),
    evidence,
  )
    ? `\n\n${EVIDENCE_NOTE}`
    : "";
  return `All ${runs.length} runs finished after ${seconds(outcome.waitedMs)}. agentReportStatus is the verdict (NOT_RUN: Strict mode refused the test case, and its agentReport says why and which mode can run it); when integrityFlagged is true, a verdict gate disagreed with it (see verdictIntegrity). Full agent reports: wopee_fetch_executed_test_cases with an executedTestCaseUuid.\n${JSON.stringify(runs, null, 2)}${note}`;
}
