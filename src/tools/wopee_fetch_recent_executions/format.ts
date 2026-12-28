// The text wopee_fetch_recent_executions returns.
import type { ExecutedTestCase } from "../shared/types.js";
import {
  EVIDENCE_NOTE,
  evidenceLines,
  hasEvidence,
  type RunEvidenceByUuid,
} from "../shared/runEvidence.js";
import { verdictGateLines } from "../shared/verdictIntegrity.js";

const REPORT_PREVIEW_LENGTH = 200;

export function formatRecentExecutions(
  executions: ExecutedTestCase[],
  evidence: RunEvidenceByUuid = new Map(),
): string {
  const lines: string[] = [
    `Recent test executions (${executions.length} most recent):`,
    "",
  ];

  for (const tc of executions) {
    // The verdict first. A run whose agent threw is FAILED underneath but INCOMPLETE on top,
    // and reporting it as FAILED tells the user their app is broken.
    const status: string = tc.agentReportStatus ?? tc.executionStatus;

    lines.push(
      `- ${tc.userStoryId}:${tc.testCaseId} [${tc.analysisIdentifier}] → ${status} (${tc.updatedAt})`,
      // The handle wopee_create_github_issue takes to attach this run's evidence.
      `  executedTestCaseUuid: ${tc.uuid}`,
      // The suite wopee_fetch_executed_test_cases filters by. The row's own suiteUuid is the
      // run's agent suite, which that tool does not accept.
      `  analysisSuiteUuid: ${tc.analysisSuiteUuid}`,
      ...verdictGateLines(tc).map((line) => `  ${line}`),
      ...evidenceLines(tc.uuid, evidence).map((line) => `  ${line}`),
    );

    // Any report, not only a FINISHED run's: an incomplete run's report is what names the
    // infrastructure error behind it. The report of a test case Strict refused is short, and the
    // reason comes after the preview would end, so it is printed whole.
    if (tc.agentReport) {
      lines.push(
        status !== "NOT_RUN" && tc.agentReport.length > REPORT_PREVIEW_LENGTH
          ? `  Report (first ${REPORT_PREVIEW_LENGTH} characters): ${tc.agentReport.slice(0, REPORT_PREVIEW_LENGTH)}...`
          : `  Report: ${tc.agentReport}`,
      );
    }
  }

  lines.push(
    "",
    `Analysis suite UUID of most recent: ${executions[0].analysisSuiteUuid}`,
    `Analysis Identifier of most recent: ${executions[0].analysisIdentifier}`,
    "",
    "For a run's full report, call wopee_fetch_executed_test_cases with suiteUuid = the run's analysisSuiteUuid, its analysisIdentifier and its executedTestCaseUuid.",
  );
  if (
    hasEvidence(
      executions.map((tc) => tc.uuid),
      evidence,
    )
  )
    lines.push("", EVIDENCE_NOTE);

  return lines.join("\n");
}
