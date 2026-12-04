import { z } from "zod";
import { requestClient, RequestError } from "../../utils/requestClient.js";
import { withRetry } from "../../utils/withRetry.js";
import { _parseError } from "../shared/helpers.js";
import {
  StopIntegrationSuite,
  StopIntegrationSuiteWithoutCounts,
} from "../shared/gql-queries.js";
import { ToolName } from "../shared/types.js";
import {
  formatFinishResult,
  isMissingCountsField,
  StoppedRun,
} from "./format.js";

const WopeeFinishVisualRunInputSchema = z.object({
  runId: z
    .string()
    .trim()
    .min(1)
    .describe("The runId wopee_start_visual_run returned."),
});

type WopeeFinishVisualRunInput = z.infer<
  typeof WopeeFinishVisualRunInputSchema
>;

type StopResult = { stopIntegrationSuite: StoppedRun | null };

const textResult = (text: string, isError = false) => ({
  content: [{ type: "text" as const, text }],
  ...(isError ? { isError } : {}),
});

const stop = (query: string, suiteUuid: string) =>
  withRetry(() => requestClient<StopResult>(query, { suiteUuid }));

export const wopeeFinishVisualRun = {
  name: ToolName.WOPEE_FINISH_VISUAL_RUN,
  config: {
    title: "Finish a visual run",
    description:
      "Close a visual run opened by wopee_start_visual_run, once every screenshot is checked. Its open scenarios close and the run shows as finished in Wopee.io Commander. Returns the Commander link to the run (url), its steps counted by status (stepCounts: ok, new, failed, approved, unresolved, pending) and its scenarios by status (scenarioCounts: passed, failed, unresolved, new). new and unresolved are neither passes nor fails: new screenshots have no baseline yet and unresolved ones differ from it, and both wait for a person to approve or reject them in Commander. Idempotent: finishing a finished run changes nothing, so call it again later to count approvals made in Commander since.",
    inputSchema: WopeeFinishVisualRunInputSchema.shape,
  },
  handler: async ({ runId }: WopeeFinishVisualRunInput) => {
    try {
      let countsSupported = true;
      let result: StopResult;
      try {
        result = await stop(StopIntegrationSuite, runId);
      } catch (error) {
        const oldApi =
          error instanceof RequestError && isMissingCountsField(error.message);
        if (!oldApi) throw error;
        // An api older than the counts refuses the whole query before it stops anything.
        countsSupported = false;
        result = await stop(StopIntegrationSuiteWithoutCounts, runId);
      }

      const run = result?.stopIntegrationSuite;
      if (!run)
        return textResult("Failed to finish the visual run: no data returned", true);

      return textResult(
        JSON.stringify(formatFinishResult(run, { countsSupported }), null, 2),
      );
    } catch (error) {
      return _parseError(error);
    }
  },
};
