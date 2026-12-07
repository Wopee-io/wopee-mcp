// What an analysis' crawl left behind, in words an MCP caller can act on. A finished suite reads
// FINISHED whether its crawl generated tests or failed and generated nothing; the crawl verdict
// (agentReportStatus) and the sections' reasons tell the two apart.
//
// Type-only imports keep this module loadable under `node --test` (strip-only mode).
import type { AnalysisSuite } from "./types.js";

const SECTIONS = ["appContext", "generalUserStories", "userStories", "testCases"] as const;
const RUNNING = new Set(["IN_PROGRESS", "IN_PROGRESS_MERGE"]);
const BUSY = new Set(["IN_QUEUE", "IN_PROGRESS"]);

const sentence = (text: string) => (/[.!?…]$/.test(text) ? text : `${text}.`);

/** Null while the analysis runs or when its crawl generated something it can be used for. */
export function describeCrawlOutcome(suite: AnalysisSuite): string | null {
  if (String(suite.suiteType) !== "ANALYSIS") return null;
  if (RUNNING.has(String(suite.suiteRunningStatus))) return null;

  const state = suite.generatedAnalysisDataState;
  const sections = SECTIONS.map((key) => state?.[key]).filter((s) => s != null);
  const generated = sections.some((s) => s.isGenerated || String(s.status) === "FINISHED");
  const reason = sections.map((s) => s.reason?.trim()).find(Boolean);
  const rerun = `rerun it with wopee_dispatch_analysis and rerun: {suiteUuid: "${suite.uuid}", analysisIdentifier: "${suite.analysisIdentifier}", mode: "FULL"}`;
  const execution = String(suite.executionStatus);

  // An errored run starts no generation, so a section it left queued stays queued.
  if (execution === "FAILED" && !generated)
    return `The crawl run failed, nothing generated.${reason ? ` ${sentence(reason)}` : ""} Read the crawl run in Commander for why, then ${rerun}.`;
  if (sections.some((s) => BUSY.has(String(s.status)))) return null;

  if (String(suite.agentReportStatus) === "FAILED") {
    if (generated)
      return "The crawl reported FAILED, but it explored the app and generation went ahead: use what was generated, and read the crawl run in Commander for what failed.";
    return `Crawl failed, nothing generated. ${sentence(reason ?? "The crawl reported FAILED")} Fix the cause (app URL, credentials, instructions), then ${rerun}.`;
  }
  if (generated) return null;
  if (reason) return sentence(reason);
  if (execution === "FINISHED" && sections.every((s) => String(s.status) === "NOT_STARTED"))
    return `The crawl finished but nothing was generated, and this Wopee.io API does not say why: the crawl may have failed. Read the crawl run in Commander, then ${rerun}.`;
  return null;
}
