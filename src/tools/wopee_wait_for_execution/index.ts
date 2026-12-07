import {
  WopeeWaitForExecutionInput,
  WopeeWaitForExecutionInputSchema,
  DEFAULT_TIMEOUT_SECONDS,
} from "./schema.js";
import { FetchExecutedTestCasesResponse, ToolName } from "../shared/types.js";
import { _parseError } from "../shared/helpers.js";
import { createFetchExecutedTestCasesInput } from "../wopee_fetch_executed_test_cases/factory.js";
import { FetchExecutedTestCasesInputSchema } from "../wopee_fetch_executed_test_cases/schema.js";
import { FetchExecutedTestCases } from "../shared/gql-queries.js";
import { requestClient } from "../../utils/requestClient.js";
import { requestCancelled } from "../../utils/requestSignal.js";
import { waitForRuns } from "./logic.js";
import { formatWaitOutcome } from "./format.js";

const POLL_INTERVAL_MS = 10_000;

export const wopeeWaitForExecution = {
  name: ToolName.WOPEE_WAIT_FOR_EXECUTION,
  config: {
    title: "Wait for run results",
    description: `Wait for runs started with wopee_dispatch_agent to finish and return their verdicts, so the user gets the result in the same conversation. Checks every 10 s and returns when every run has finished, or after timeoutSeconds (default ${DEFAULT_TIMEOUT_SECONDS}) with "still running": then call it again with the same input until the runs finish, and report each verdict (agentReportStatus) with its evidence. Read-only: starts nothing and changes nothing. Pass the analysisSuiteUuid and the executedTestCaseUuids that wopee_dispatch_agent returned. If your client cannot wait this long, use wopee_fetch_executed_test_cases or wopee_fetch_recent_executions instead and check back later.`,
    inputSchema: WopeeWaitForExecutionInputSchema.shape,
  },
  handler: async (input: WopeeWaitForExecutionInput) => {
    try {
      const query = FetchExecutedTestCasesInputSchema.parse(
        createFetchExecutedTestCasesInput(input),
      );
      const outcome = await waitForRuns(
        {
          uuids: input.executedTestCaseUuids,
          timeoutMs: (input.timeoutSeconds ?? DEFAULT_TIMEOUT_SECONDS) * 1000,
          intervalMs: POLL_INTERVAL_MS,
        },
        {
          fetchRuns: async () => {
            const result = await requestClient<{
              fetchExecutedTestCases: FetchExecutedTestCasesResponse[];
            }>(FetchExecutedTestCases, { input: query });
            return (result?.fetchExecutedTestCases ?? []).flatMap(
              (group) => group.executedTestCases,
            );
          },
          now: () => Date.now(),
          sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
          cancelled: requestCancelled,
        },
      );
      return {
        content: [
          {
            type: "text" as const,
            text: formatWaitOutcome(outcome, input.suiteUuid),
          },
        ],
      };
    } catch (error) {
      return _parseError(error);
    }
  },
};
