import { requireProjectUuid } from "../../utils/getConfig.js";
import { requestClient } from "../../utils/requestClient.js";
import { safeToRepeat } from "../../utils/requestErrors.js";
import { withRetry } from "../../utils/withRetry.js";
import { _parseError, textResult } from "../shared/helpers.js";
import { CreateIntegrationSuite } from "../shared/gql-queries.js";
import { ToolName } from "../shared/types.js";
import { findVisualRun, noSuchRun } from "../shared/visualRun.js";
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

export const wopeeStartVisualRun = {
  name: ToolName.WOPEE_START_VISUAL_RUN,
  config: {
    title: "Start a visual run",
    description:
      "Open a visual testing run in Wopee.io Commander, the first of three steps: wopee_start_visual_run, then wopee_check_visual for each screenshot, then wopee_finish_visual_run. Returns runId, which the other two take. Not idempotent: each call opens a new run, with the date, time and 4 random characters appended to name, so it never appends to an older run of the same name. To add screenshots to an existing run instead (one opened earlier, or by an SDK in CI), pass its runId; a runId the project does not have is an error and opens nothing. branch defaults to 'master', as in the Wopee.io SDKs. Uses WOPEE_PROJECT_UUID.",
    inputSchema: WopeeStartVisualRunInputSchema.shape,
  },
  handler: async (input: WopeeStartVisualRunInput) => {
    try {
      const projectUuid = requireProjectUuid();
      // The api opens a new run for an id it does not know, so the id is checked first.
      if (input.runId && (await findVisualRun(projectUuid, input.runId)) === null)
        return textResult(
          `${noSuchRun(input.runId)} No run was opened. To open a new one, call wopee_start_visual_run without runId.`,
          true,
        );
      const variables = createStartVisualRunInput(input, projectUuid);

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
