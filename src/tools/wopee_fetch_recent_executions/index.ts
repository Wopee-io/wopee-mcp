import { requireProjectUuid } from "../../utils/getConfig.js";
import { requestClient } from "../../utils/requestClient.js";
import { _parseError } from "../shared/helpers.js";
import { ExecutedTestCase, ToolName } from "../shared/types.js";
import { FetchRecentExecutedTestCases } from "../shared/gql-queries.js";
import { formatRecentExecutions } from "./format.js";
import { loadRunEvidence } from "../shared/loadRunEvidence.js";

export const wopeeFetchRecentExecutions = {
  name: ToolName.WOPEE_FETCH_RECENT_EXECUTIONS,
  config: {
    title: "List recent runs",
    description:
      "Fetch the most recent test case executions for the current project (up to 20, newest first). Use this to check the status of recently dispatched tests without needing to remember specific suite UUIDs. Returns each run's verdict (PASSED, FAILED, INCOMPLETE — the run never established a result, e.g. an infrastructure error, and says nothing about the application — or NOT_RUN: Strict mode refused the test case because it needs AI, and the report says which mode can run it) or, for a run with no verdict yet, its execution status (IN_QUEUE, IN_PROGRESS, FINISHED, FAILED, STOPPED), plus the first 200 characters of each agent report (the whole report for NOT_RUN) and, when a verdict gate disagreed with the verdict, which gate and why. Each run also carries, when the api provides them, a runUrl (the run in Commander, for a signed-in project member) and a screenshotUrl (a JPEG of the failing step or the last screen reached, open with no login for about 1 hour) to show in a chat or upload to a ticket right away. Each run carries its executedTestCaseUuid, analysisSuiteUuid and analysis identifier: for a run's full report, call wopee_fetch_executed_test_cases with suiteUuid = that analysisSuiteUuid, the analysisIdentifier and the executedTestCaseUuid. Takes no input; uses WOPEE_PROJECT_UUID from environment. Prefer this tool when the user asks 'what's the status?' or 'how did the tests go?' and you don't have the specific suite UUID handy.",
  },
  handler: async () => {
    try {
      const WOPEE_PROJECT_UUID = requireProjectUuid();

      const result = await requestClient<{
        fetchRecentExecutedTestCases: ExecutedTestCase[];
      }>(FetchRecentExecutedTestCases, {
        projectUuid: WOPEE_PROJECT_UUID,
      });

      const executions = result?.fetchRecentExecutedTestCases ?? [];

      return {
        content: [
          {
            type: "text" as const,
            text:
              executions.length === 0
                ? "No recent test executions found for this project."
                : formatRecentExecutions(
                    executions,
                    await loadRunEvidence(executions),
                  ),
          },
        ],
      };
    } catch (error) {
      return _parseError(error);
    }
  },
};
