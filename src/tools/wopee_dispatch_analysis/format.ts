// The text an MCP caller reads back after dispatching an analysis — its handle to follow the crawl.
//
// Type-only imports keep this module loadable under `node --test` (strip-only mode).
import type { AnalysisSuite } from "../shared/types.js";

export function formatAnalysisDispatched(suite: AnalysisSuite): string {
  return [
    "ANALYSIS DISPATCHED — the crawl is RUNNING (not yet finished).",
    "",
    "Tracking:",
    `- Suite UUID: ${suite.uuid}`,
    `- Analysis Identifier: ${suite.analysisIdentifier ?? "N/A"}`,
    `- Status: ${suite.suiteRunningStatus ?? "N/A"}`,
    ...(suite.name ? [`- Name: ${suite.name}`] : []),
    "",
    `Call wopee_wait_for_analysis with suiteUuid "${suite.uuid}" now, and again while it answers "still running"; expect 5-10 minutes. Then report the result. Do not dispatch it again meanwhile.`,
    "If your client cannot wait, read wopee_fetch_analysis_suites later: the analysis is done when its suiteRunningStatus is no longer IN_PROGRESS and its test cases show as generated, or when it carries a crawlOutcome (the crawl failed or generated nothing).",
  ].join("\n");
}
