import { _parseError, textResult } from "../shared/helpers.js";
import {
  hasUrlPassword,
  secretKeys,
  secretsRefusal,
  startingUrlRefusal,
} from "../shared/secretVariables.js";
import { projectUrl } from "../shared/commanderLinks.js";
import {
  DispatchAnalysisInputSchema,
  WopeeDispatchAnalysisInput,
  WopeeDispatchAnalysisInputSchema,
  WopeeDispatchAnalysisRemoteInputSchema,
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
      "Create a new analysis suite AND dispatch an AI crawling agent in one step. The agent opens a real browser, navigates from the starting URL, discovers pages, and maps the application structure. Use this when you want to auto-analyze a web app — it combines suite creation and crawling. Use wopee_create_blank_suite instead if you want to manually populate the suite. Optional inputs: startingUrl (default: the app URL in the project settings), cookiesPreference, free-text instructions to guide the crawl, custom variables, and a rerun of an existing suite (inputs left out keep the suite's values). The crawl signs in with the variables TESTING_USERNAME and TESTING_PASSWORD when they are set in Commander. Not idempotent: each call creates a new suite and starts a new crawl. Side effects: creates a suite and execution records on the platform. On the Free plan the user's first analysis uses no steps, once per account; later analyses do. Rate limit: 10 seconds between dispatches per project; concurrent calls auto-retry with exponential backoff. Returns the suite UUID, analysis identifier and status; poll wopee_fetch_analysis_suites every 30-60 s to follow it (5-10 minutes).",
    inputSchema: WopeeDispatchAnalysisInputSchema.shape,
    remoteInputSchema: WopeeDispatchAnalysisRemoteInputSchema.shape,
  },

  handler: async (input: WopeeDispatchAnalysisInput) => {
    try {
      if (getConfig().WOPEE_REMOTE) {
        const secrets = secretKeys(input.additionalVariables);
        if (secrets.length > 0) {
          const refusal = secretsRefusal(secrets, {
            projectUrl: await projectUrl(),
            suiteUuid: input.rerun?.suiteUuid,
          });
          return textResult(refusal, true);
        }
        if (hasUrlPassword(input.startingUrl ?? ""))
          return textResult(startingUrlRefusal(await projectUrl()), true);
      }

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
