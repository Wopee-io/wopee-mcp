import { requireProjectUuid } from "../../utils/getConfig.js";
import { requestClient } from "../../utils/requestClient.js";
import { safeToRepeat } from "../../utils/requestErrors.js";
import { withRetry } from "../../utils/withRetry.js";
import { _parseError } from "../shared/helpers.js";
import { CreateIntegrationSuite } from "../shared/gql-queries.js";
import { ToolName } from "../shared/types.js";
import { createStartVisualRunInput } from "./factory.js";
import {
  WopeeStartVisualRunInput,
  WopeeStartVisualRunInputSchema,
} from "./schema.js";

interface IntegrationSuite {
  uuid: string;
  name: string;
  suiteRunningStatus: string | null;
  suiteIntegrationConfig: { branchName: string | null } | null;
}

const textResult = (text: string, isError = false) => ({
  content: [{ type: "text" as const, text }],
  ...(isError ? { isError } : {}),
});

export const wopeeStartVisualRun = {
  name: ToolName.WOPEE_START_VISUAL_RUN,
  config: {
    title: "Start a visual run",
    description:
      "Open a visual testing run in Wopee.io Commander, the first of three steps: wopee_start_visual_run, then wopee_check_visual for each screenshot, then wopee_finish_visual_run. Returns runId, which the other two take. Not idempotent: each call opens a new run, with the date, time and 4 random characters appended to name, so it never appends to an older run of the same name. To add screenshots to an existing run instead (one opened earlier, or by an SDK in CI), pass its runId. branch defaults to 'master', as in the Wopee.io SDKs. Uses WOPEE_PROJECT_UUID.",
    inputSchema: WopeeStartVisualRunInputSchema.shape,
  },
  handler: async (input: WopeeStartVisualRunInput) => {
    try {
      const variables = createStartVisualRunInput(input, requireProjectUuid());

      // Opening a run must not run twice; joining one may.
      const result = await withRetry(
        () =>
          requestClient<{ createIntegrationSuite: IntegrationSuite | null }>(
            CreateIntegrationSuite,
            variables,
          ),
        input.runId ? undefined : { retryIf: safeToRepeat },
      );

      const run = result?.createIntegrationSuite;
      if (!run)
        return textResult(
          "Failed to start the visual run: no data returned",
          true,
        );

      const joined = Boolean(input.runId) && run.uuid === input.runId;
      return textResult(
        JSON.stringify(
          {
            runId: run.uuid,
            name: run.name,
            branch: run.suiteIntegrationConfig?.branchName ?? null,
            status: run.suiteRunningStatus,
            joined,
            ...(input.runId && !joined
              ? {
                  note: `This project has no run ${input.runId}, so a new run was opened instead.`,
                }
              : {}),
            next: "Pass runId to wopee_check_visual for each screenshot, then to wopee_finish_visual_run.",
          },
          null,
          2,
        ),
      );
    } catch (error) {
      return _parseError(error);
    }
  },
};
