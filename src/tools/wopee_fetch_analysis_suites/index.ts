import { requireProjectUuid } from "../../utils/getConfig.js";
import { requestClient } from "../../utils/requestClient.js";
import { _parseError } from "../shared/helpers.js";
import { requestWithGenerationReason } from "../shared/generationReasonFallback.js";
import { describeCrawlOutcome } from "../shared/crawlOutcome.js";
import { AnalysisSuite, ToolName } from "../shared/types.js";
import { FetchAnalysisSuites } from "../shared/gql-queries.js";

export const wopeeFetchAnalysisSuites = {
  name: ToolName.WOPEE_FETCH_ANALYSIS_SUITES,
  config: {
    title: "List analyses",
    description:
      "List all analysis suites in the current project. Returns an array of suite objects with UUIDs, names, types (ANALYSIS, AGENT, etc.), and running statuses (IDLE, IN_PROGRESS, FINISHED). Use this to discover existing suites before calling other tools — you need a suite UUID for wopee_generate_artifact, wopee_fetch_artifact, wopee_update_artifact, and wopee_dispatch_agent. Read-only: does not create or modify anything. Takes no input; works in the connected project. Returns an empty array if no suites exist. An analysis carries agentReportStatus (its crawl's verdict) and, when its crawl failed or generated nothing, crawlOutcome: what happened and how to rerun it. Report crawlOutcome instead of waiting for tests that will not come.",
  },
  handler: async () => {
    try {
      const WOPEE_PROJECT_UUID = requireProjectUuid();

      const result = await requestWithGenerationReason<{
        fetchAnalysisSuites: AnalysisSuite[];
      }>(requestClient, FetchAnalysisSuites, {
        projectUuid: WOPEE_PROJECT_UUID,
      });

      if (!result?.fetchAnalysisSuites)
        return {
          content: [
            {
              type: "text" as const,
              text: "Failed to fetch analysis suites: no data returned",
            },
          ],
        };

      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(
              result.fetchAnalysisSuites.map((suite) => {
                const crawlOutcome = describeCrawlOutcome(suite);
                return crawlOutcome ? { ...suite, crawlOutcome } : suite;
              }),
              null,
              2,
            ),
          },
        ],
      };
    } catch (error) {
      return _parseError(error);
    }
  },
};
