import {
  WopeeWaitForExecutionInput,
  WopeeWaitForExecutionInputSchema,
} from "./schema.js";
import { DEFAULT_TIMEOUT_SECONDS, waitSeconds } from "../shared/waitLimits.js";
import { getConfig } from "../../utils/getConfig.js";
import { FetchExecutedTestCasesResponse, ToolName } from "../shared/types.js";
import { _parseError } from "../shared/helpers.js";
import { createFetchExecutedTestCasesInput } from "../wopee_fetch_executed_test_cases/factory.js";
import { FetchExecutedTestCasesInputSchema } from "../wopee_fetch_executed_test_cases/schema.js";
import { FetchExecutedTestCases } from "../shared/gql-queries.js";
import { requestClient } from "../../utils/requestClient.js";
import { requestCancelled } from "../../utils/requestSignal.js";
import { progressReporter, type RequestExtra } from "../../utils/progress.js";
import { stillRunning, waitForRuns } from "./logic.js";
import { formatWaitOutcome } from "./format.js";
import { loadRunEvidence } from "../shared/loadRunEvidence.js";

const POLL_INTERVAL_MS = 10_000;

export const wopeeWaitForExecution = {
  name: ToolName.WOPEE_WAIT_FOR_EXECUTION,
  config: {
    title: "Wait for run results",
    description: `Wait for runs started with wopee_dispatch_agent to finish and return their verdicts, so the user gets the result in the same conversation. Checks every 10 s and returns when every run has finished, or after timeoutSeconds (default ${DEFAULT_TIMEOUT_SECONDS}) with "still running": then call it again with the same input until the runs finish, and report each verdict (agentReportStatus) with its evidence. NOT_RUN means Strict mode refused the test case because it needs AI: it is neither a pass nor a fail, so report the reason from its agentReport and ask the user before running it in the mode the report names. The finished answer carries, when the api provides them, each run's runUrl (the run in Commander, for a signed-in project member) and screenshotUrl (a JPEG of the failing step or the last screen reached, open with no login for about 1 hour): show the screenshot or upload it to the ticket right away, and post runUrl as the lasting link. Read-only: starts nothing and changes nothing. Pass the analysisSuiteUuid and the executedTestCaseUuids that wopee_dispatch_agent returned. If your client cannot wait this long, use wopee_fetch_executed_test_cases or wopee_fetch_recent_executions instead and check back later.`,
    inputSchema: WopeeWaitForExecutionInputSchema.shape,
  },
  handler: async (input: WopeeWaitForExecutionInput, extra?: RequestExtra) => {
    try {
      const timeoutSeconds = waitSeconds(input.timeoutSeconds, { remote: getConfig().WOPEE_REMOTE });
      const report = progressReporter(extra, timeoutSeconds);
      const query = FetchExecutedTestCasesInputSchema.parse(
        createFetchExecutedTestCasesInput(input),
      );
      const outcome = await waitForRuns(
        {
          uuids: input.executedTestCaseUuids,
          timeoutMs: timeoutSeconds * 1000,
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
          onWaiting: (waitedMs, runs) =>
            report(
              waitedMs,
              `${runs.filter((run) => !stillRunning(run)).length} of ${runs.length} runs finished`,
            ),
        },
      );
      return {
        content: [
          {
            type: "text" as const,
            text: formatWaitOutcome(
              outcome,
              input.suiteUuid,
              // Only for the final answer: a run still in progress has no screenshot yet.
              outcome.kind === "finished"
                ? await loadRunEvidence(outcome.runs)
                : undefined,
            ),
          },
        ],
      };
    } catch (error) {
      return _parseError(error);
    }
  },
};
