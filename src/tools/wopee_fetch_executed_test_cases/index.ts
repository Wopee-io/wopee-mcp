import {
  WopeeFetchExecutedTestCasesInput,
  WopeeFetchExecutedTestCasesInputSchema,
  FetchExecutedTestCasesInputSchema,
} from "./schema.js";
import { FetchExecutedTestCasesResponse, ToolName } from "../shared/types.js";
import { _parseError } from "../shared/helpers.js";
import { createFetchExecutedTestCasesInput } from "./factory.js";
import { FetchExecutedTestCases } from "../shared/gql-queries.js";
import { requestClient } from "../../utils/requestClient.js";
import { formatExecutedTestCases } from "./format.js";
import { loadRunEvidence } from "../shared/loadRunEvidence.js";

export const wopeeFetchExecutedTestCases = {
  name: ToolName.WOPEE_FETCH_EXECUTED_TEST_CASES,
  config: {
    title: "Get run results",
    description:
      "Retrieve results of test cases executed by the autonomous agent. Returns each test case with its execution status (IN_PROGRESS, FINISHED, FAILED), verdict (agentReportStatus: PASSED, FAILED, INCOMPLETE, or NOT_RUN when Strict mode refused the test case because it needs AI, with the reason in the agent report), full agent report (natural language findings), code report (technical details), and verdictIntegrity: when integrityFlagged is true, a verdict gate disagreed with the verdict, and verdictIntegrity names each gate with its evidence and the verdict the gates would have given — use it to explain the disagreement. Each run also carries, when the api provides them, runUrl (the run in Commander, for a signed-in project member), failingStep, and screenshotUrl: a JPEG of the failing step, or of the last screen a passed run reached, that opens with no login until screenshotExpiresAt (about 1 hour) so it can be shown in a chat or uploaded to a ticket right away; with more than 20 runs only the 20 newest finished ones get links, so pass executedTestCaseUuid for one run's. Read-only: does not trigger any execution. Use this after wopee_dispatch_agent to check results — if status is IN_PROGRESS, wait and call again. Requires the analysis suite UUID (a run's analysisSuiteUuid, not its own suiteUuid). Optionally accepts an analysis identifier (e.g. A068, found in suite data) to filter to a specific analysis run, and an executedTestCaseUuid to return only that run. Do NOT use this to fetch test artifacts like user stories or code — use wopee_fetch_artifact for that.",
    inputSchema: WopeeFetchExecutedTestCasesInputSchema.shape,
  },
  handler: async (input: WopeeFetchExecutedTestCasesInput) => {
    try {
      const factoryInput = createFetchExecutedTestCasesInput(input);
      const parsedInput = FetchExecutedTestCasesInputSchema.parse(factoryInput);

      const result = await requestClient<{
        fetchExecutedTestCases: FetchExecutedTestCasesResponse[];
      }>(FetchExecutedTestCases, {
        input: parsedInput,
      });

      if (!result?.fetchExecutedTestCases)
        return {
          content: [
            {
              type: "text" as const,
              text: "Failed to fetch executed test cases: no data returned",
            },
          ],
        };

      const runs = result.fetchExecutedTestCases
        .flatMap((group) => group.executedTestCases)
        .filter(
          (run) =>
            !input.executedTestCaseUuid ||
            run.uuid === input.executedTestCaseUuid,
        );

      return {
        content: [
          {
            type: "text" as const,
            text: formatExecutedTestCases(
              result.fetchExecutedTestCases,
              input,
              await loadRunEvidence(runs),
            ),
          },
        ],
      };
    } catch (error) {
      return _parseError(error);
    }
  },
};
