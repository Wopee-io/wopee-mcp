import { _parseError } from "../shared/helpers.js";
import {
  DispatchAnalysisInputSchema,
  WopeeDispatchAnalysisInput,
  WopeeDispatchAnalysisInputSchema,
} from "./schema.js";
import { createDispatchAnalysisInput } from "./factory.js";
import { formatAnalysisDispatched } from "./format.js";
import { DispatchAnalysis } from "../shared/gql-queries.js";
import {
  dispatchSourceHeaders,
  requestClient,
} from "../../utils/requestClient.js";
import { getConfig } from "../../utils/getConfig.js";
import { withRetry } from "../../utils/withRetry.js";
import { safeToRepeat } from "../../utils/requestErrors.js";
import { AnalysisSuite, ToolName } from "../shared/types.js";

export const wopeeDispatchAnalysis = {
  name: ToolName.WOPEE_DISPATCH_ANALYSIS,
  config: {
    title: "Analyze the app",
    description:
      "Create a new analysis suite AND dispatch an AI crawling agent in one step. The agent opens a real browser, navigates from the starting URL, discovers pages, and maps the application structure. Use this when you want to auto-analyze a web app — it combines suite creation and crawling. Use wopee_create_blank_suite instead if you want to manually populate the suite. Optional inputs: startingUrl (default: the app URL in the project settings), username and password of a test account, cookiesPreference, free-text instructions to guide the crawl, custom variables, and a rerun of an existing suite (inputs left out keep the suite's values). Not idempotent: each call creates a new suite and starts a new crawl. Side effects: creates a suite and execution records on the platform, and when the crawl succeeds Wopee.io runs up to 4 of the new test cases by itself. On the Free plan the user's first analysis and those runs use no steps; later ones do. Rate limit: 10 seconds between dispatches per project; concurrent calls auto-retry with exponential backoff. Returns the suite UUID, analysis identifier and status; then call wopee_wait_for_analysis with the suite UUID to get the result (5-10 minutes).",
    inputSchema: WopeeDispatchAnalysisInputSchema.shape,
  },

  handler: async (input: WopeeDispatchAnalysisInput) => {
    try {
      const rawInput = createDispatchAnalysisInput(input);
      const parsedInput = DispatchAnalysisInputSchema.parse(rawInput);

      const result = await withRetry(
        () =>
          requestClient<{ dispatchAnalysis: AnalysisSuite }>(
            DispatchAnalysis,
            { input: parsedInput },
            { headers: dispatchSourceHeaders(getConfig().WOPEE_INSIDE_COMMANDER) },
          ),
        { retryIf: safeToRepeat },
      );

      if (!result?.dispatchAnalysis)
        return {
          content: [
            {
              type: "text" as const,
              text: "Failed to dispatch agent: no analysis suite returned",
            },
          ],
          isError: true,
        };

      return {
        content: [
          {
            type: "text" as const,
            text: formatAnalysisDispatched(result.dispatchAnalysis),
          },
        ],
      };
    } catch (error) {
      return _parseError(error);
    }
  },
};
