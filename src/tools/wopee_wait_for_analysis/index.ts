import {
  WopeeWaitForAnalysisInput,
  WopeeWaitForAnalysisInputSchema,
} from "./schema.js";
import { getConfig, requireProjectUuid } from "../../utils/getConfig.js";
import { progressReporter, type RequestExtra } from "../../utils/progress.js";
import { requestClient } from "../../utils/requestClient.js";
import { requestCancelled } from "../../utils/requestSignal.js";
import { describeCrawlOutcome } from "../shared/crawlOutcome.js";
import { requestWithGenerationReason } from "../shared/generationReasonFallback.js";
import { FetchAnalysisRuns, FetchAnalysisSuites, SetupCheck } from "../shared/gql-queries.js";
import { _parseError, textResult } from "../shared/helpers.js";
import { DEFAULT_TIMEOUT_SECONDS, waitSeconds } from "../shared/waitLimits.js";
import { AnalysisSuite, ToolName } from "../shared/types.js";
import { formatAnalysisWait } from "./format.js";
import { waitForAnalysis, type AnalysisRun } from "./logic.js";

const POLL_INTERVAL_MS = 10_000;

export const wopeeWaitForAnalysis = {
  name: ToolName.WOPEE_WAIT_FOR_ANALYSIS,
  config: {
    title: "Wait for an analysis",
    description: `Wait for an analysis started with wopee_dispatch_analysis to finish and return its result: whether the crawl worked, whether test cases are ready, and the runs Wopee.io started from them. Checks every 10 s and returns when the analysis has finished, when its crawl waits for a person (a login, a code, a CAPTCHA), or after timeoutSeconds (default ${DEFAULT_TIMEOUT_SECONDS}) with "still running": then call it again with the same input. An analysis takes 5-10 minutes or more. Sends progress notifications to clients that ask for them. Read-only: starts nothing and changes nothing. For the verdicts of test runs use wopee_wait_for_execution.`,
    inputSchema: WopeeWaitForAnalysisInputSchema.shape,
  },
  handler: async (input: WopeeWaitForAnalysisInput, extra?: RequestExtra) => {
    try {
      const projectUuid = requireProjectUuid();
      const { suiteUuid } = input;
      const timeoutSeconds = waitSeconds(input.timeoutSeconds, { remote: getConfig().WOPEE_REMOTE });

      const outcome = await waitForAnalysis(
        { timeoutMs: timeoutSeconds * 1000, intervalMs: POLL_INTERVAL_MS },
        {
          fetchSuite: async () => {
            const result = await requestWithGenerationReason<{
              fetchAnalysisSuites: AnalysisSuite[];
            }>(requestClient, FetchAnalysisSuites, { projectUuid });
            return result?.fetchAnalysisSuites?.find(({ uuid }) => uuid === suiteUuid);
          },
          fetchRuns: () => fetchRuns(projectUuid, suiteUuid),
          crawlOutcome: describeCrawlOutcome,
          now: () => Date.now(),
          sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
          cancelled: requestCancelled,
          onWaiting: progressReporter(extra, timeoutSeconds),
        },
      );

      const commanderUrl = outcome.kind === "needsPerson" ? await crawlUrl(suiteUuid, outcome.crawl.uuid) : null;
      return textResult(
        formatAnalysisWait(outcome, {
          suiteUuid,
          crawlOutcome: outcome.kind === "finished" ? describeCrawlOutcome(outcome.suite) : null,
          commanderUrl,
        }),
        outcome.kind === "missing",
      );
    } catch (error) {
      return _parseError(error);
    }
  },
};

/** The live crawl in Commander, or null: the link is an extra, and an older api or a session has no setupCheck. */
async function crawlUrl(suiteUuid: string, crawlUuid: string): Promise<string | null> {
  try {
    const result = await requestClient<{ setupCheck: { commanderUrl: string } | null }>(SetupCheck, {});
    const url = result?.setupCheck?.commanderUrl;
    return url ? `${url}&tab=ANALYSIS&analysisId=${suiteUuid}&cockpit=${crawlUuid}` : null;
  } catch {
    return null;
  }
}

/** Best effort: the suite alone says when the analysis is done. */
async function fetchRuns(projectUuid: string, suiteUuid: string): Promise<AnalysisRun[] | null> {
  try {
    const result = await requestClient<{
      fetchExecutedTestCases: { executedTestCases: AnalysisRun[] }[];
    }>(FetchAnalysisRuns, { input: { projectUuid, analysisSuiteUuid: suiteUuid } });
    return (result?.fetchExecutedTestCases ?? []).flatMap((group) => group.executedTestCases);
  } catch {
    return null;
  }
}
