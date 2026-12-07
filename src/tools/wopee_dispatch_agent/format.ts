// The text an MCP caller reads back after a dispatch — its only tracking handle.
//
// Imports are type-only so this module has no runtime dependencies, which keeps it unit-testable
// under `node --test` (strip-only mode cannot load the enums in shared/types.ts).
import type { ExecutedTestCase } from "../shared/types.js";
import type { WopeeDispatchAgentInput } from "./schema.js";

export interface DispatchFormatOptions {
  /** Running inside the Commander Assistant (WOPEE_AUTH_TOKEN set), which posts results to chat. */
  insideCommander: boolean;
}

export function formatDispatchSuccess(
  testCases: ExecutedTestCase[],
  input: WopeeDispatchAgentInput,
  { insideCommander }: DispatchFormatOptions,
): string {
  // The input suite is the analysis suite being run. Each row's own suiteUuid is the run's agent
  // suite, which wopee_fetch_executed_test_cases does not accept, so it is not offered here.
  const analysisSuiteUuid = testCases[0]?.analysisSuiteUuid ?? input.suiteUuid;
  const analysisIdentifier = testCases[0]?.analysisIdentifier ?? input.analysisIdentifier;
  const lines: string[] = [
    "DISPATCH SUCCESSFUL — tests are now RUNNING (not yet completed).",
    "",
    "Tracking:",
    `- Analysis Suite UUID: ${analysisSuiteUuid}`,
    `- Analysis Identifier: ${analysisIdentifier}`,
    "",
    "Test cases dispatched:",
  ];

  // Each row's uuid and run name are the handles for tracking THIS dispatch (backlog#4382).
  // The run name is the GitHub Actions title verbatim and is unique per dispatch, so a caller
  // no longer has to guess which of several identically-named runs is its own.
  for (const tc of testCases) {
    lines.push(
      `- ${tc.userStoryId}:${tc.testCaseId} → executionStatus: ${tc.executionStatus}`,
      `  executedTestCaseUuid: ${tc.uuid}`,
      ...(tc.runName ? [`  runName: ${tc.runName}`] : []),
    );
  }

  const runUuids = testCases.map((tc) => `"${tc.uuid}"`).join(", ");
  lines.push(
    "",
    "IMPORTANT: These tests are RUNNING. Do NOT report them as passed or failed yet.",
    ...(insideCommander
      ? [
          "Tell the user their tests are running and results will be available shortly (typically 1-3 minutes).",
          "You will receive a follow-up notification in chat when tests complete with full results.",
        ]
      : [
          `Next: call wopee_wait_for_execution with suiteUuid ${analysisSuiteUuid}, analysisIdentifier ${analysisIdentifier} and executedTestCaseUuids [${runUuids}]. It returns the verdicts, or "still running" before your tool-call time limit: call it again with the same input until every run has finished, then report each verdict (agentReportStatus) in this conversation without waiting for the user to ask.`,
          `Only if your client cannot call it: poll wopee_fetch_executed_test_cases with suiteUuid ${analysisSuiteUuid}, analysisIdentifier ${analysisIdentifier} and the executedTestCaseUuid (it also returns the full agent report) every 30-60 s until executionStatus is FINISHED or FAILED.`,
        ]),
  );

  return lines.join("\n");
}

/**
 * The text for a dispatch that did not start. A usage limit or an auth error is named as such
 * with its hint, so the agent stops retrying; anything else may be transient.
 */
export function formatDispatchFailure(
  error: { message: string; code?: string },
  hint: string | null,
): string {
  if (error.code === "USAGE_LIMIT_EXCEEDED" || error.code === "AUTH_ERROR") {
    const what =
      error.code === "USAGE_LIMIT_EXCEEDED"
        ? "usage limit reached"
        : "authentication failed";
    return [
      `DISPATCH FAILED (${what}) — tests were NOT started.`,
      `Reason: [${error.code}] ${error.message}`,
      ...(hint ? [hint] : []),
    ].join("\n");
  }
  return `DISPATCH FAILED — tests were NOT started.\nReason: ${error.message}\nThis is a dispatch/infrastructure error, not a test failure. Suggest the user try again.`;
}
