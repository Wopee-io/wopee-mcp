// Polls one analysis until it has finished, needs a person, or the time is up. Kept free of enum
// imports and I/O so `node --test` (strip-only TS) can cover it.
import type { AnalysisSuite } from "../shared/types.js";

/** A row of the analysis: its crawl, or a run of one of its test cases. */
export type AnalysisRun = {
  uuid: string;
  userStoryId: string;
  testCaseId: string;
  executionStatus: string;
  controlState?: string | null;
  createdAt: string;
  updatedAt?: string;
};

export type AnalysisWaitOutcome = { waitedMs: number } & (
  | { kind: "missing" }
  | { kind: "running"; suite: AnalysisSuite }
  | { kind: "needsPerson"; suite: AnalysisSuite; crawl: AnalysisRun }
  | { kind: "finished"; suite: AnalysisSuite; runs: AnalysisRun[] }
);

export interface AnalysisWaitDeps {
  fetchSuite: () => Promise<AnalysisSuite | undefined>;
  /** Null when the api did not answer: the wait then goes on without what the rows say. */
  fetchRuns: () => Promise<AnalysisRun[] | null>;
  /** What the crawl left behind when it failed or generated nothing (describeCrawlOutcome). */
  crawlOutcome: (suite: AnalysisSuite) => string | null;
  now: () => number;
  sleep: (ms: number) => Promise<void>;
  cancelled: () => boolean;
  onWaiting?: (waitedMs: number, message: string) => void;
}

// The user story id the api gives a crawl's own row.
const CRAWL_USER_STORY_ID = "__cockpit__";
const SECTIONS = ["appContext", "generalUserStories", "userStories", "testCases"] as const;

const crawling = (suite: AnalysisSuite) =>
  ["IN_PROGRESS", "IN_PROGRESS_MERGE"].includes(String(suite.suiteRunningStatus));

const statusOf = (suite: AnalysisSuite, section: (typeof SECTIONS)[number]) =>
  String(suite.generatedAnalysisDataState?.[section]?.status);

const generating = (suite: AnalysisSuite) =>
  SECTIONS.some((section) => ["IN_QUEUE", "IN_PROGRESS"].includes(statusOf(suite, section)));

/** The newest crawl of the analysis (a rerun adds one). A headless crawl has none. */
export function latestCrawl(runs: AnalysisRun[]): AnalysisRun | undefined {
  return runs
    .filter((run) => run.userStoryId === CRAWL_USER_STORY_ID)
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))[0];
}

/** The test case runs the latest crawl started by itself. */
export function runsOfLatestCrawl(runs: AnalysisRun[]): AnalysisRun[] {
  const crawl = latestCrawl(runs);
  if (!crawl) return [];
  return runs.filter(
    (run) =>
      run.userStoryId !== CRAWL_USER_STORY_ID &&
      Date.parse(run.createdAt) >= Date.parse(crawl.createdAt),
  );
}

export async function waitForAnalysis(
  { timeoutMs, intervalMs }: { timeoutMs: number; intervalMs: number },
  { fetchSuite, fetchRuns, crawlOutcome, now, sleep, cancelled, onWaiting }: AnalysisWaitDeps,
): Promise<AnalysisWaitOutcome> {
  const start = now();
  let settledBefore = false;
  for (;;) {
    const suite = await fetchSuite();
    if (!suite) return { kind: "missing", waitedMs: now() - start };

    if (crawling(suite)) {
      settledBefore = false;
      const crawl = latestCrawl((await fetchRuns()) ?? []);
      if (crawl?.controlState === "AWAITING_HUMAN")
        return { kind: "needsPerson", suite, crawl, waitedMs: now() - start };
    } else if (!generating(suite) || crawlOutcome(suite)) {
      // Between two sections nothing is queued for a moment, so an analysis without its test cases
      // counts as finished only when the next check finds it the same.
      if (settledBefore || statusOf(suite, "testCases") === "FINISHED") {
        const runs = runsOfLatestCrawl((await fetchRuns()) ?? []);
        return { kind: "finished", suite, runs, waitedMs: now() - start };
      }
      settledBefore = true;
    } else {
      settledBefore = false;
    }

    const waitedMs = now() - start;
    const left = timeoutMs - waitedMs;
    if (left <= 0 || cancelled()) return { kind: "running", suite, waitedMs };
    onWaiting?.(
      waitedMs,
      crawling(suite) ? "The agent is exploring the app" : "Writing user stories and test cases",
    );
    await sleep(Math.min(intervalMs, left));
  }
}
