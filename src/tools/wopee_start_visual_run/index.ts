import { getConfig, requireProjectUuid } from "../../utils/getConfig.js";
import { requestClient } from "../../utils/requestClient.js";
import { safeToRepeat } from "../../utils/requestErrors.js";
import { withRetry } from "../../utils/withRetry.js";
import { _parseError, textResult } from "../shared/helpers.js";
import {
  CreateIntegrationSuite,
  CreateIntegrationSuiteWithUpload,
} from "../shared/gql-queries.js";
import { ToolName } from "../shared/types.js";
import { findVisualRun, noSuchRun } from "../shared/visualRun.js";
import { createStartVisualRunInput } from "./factory.js";
import {
  WopeeStartVisualRunInput,
  WopeeStartVisualRunInputSchema,
} from "./schema.js";
import { describeUpload, UploadWindow } from "./upload.js";

interface IntegrationSuite {
  uuid: string;
  name: string;
  suiteRunningStatus: string | null;
  suiteIntegrationConfig: { branchName: string | null } | null;
  uploadWindow?: UploadWindow | null;
}

const ABOUT_RUNS =
  "Not idempotent: each call opens a new run, with the date, time and 4 random characters appended to name, so it never appends to an older run of the same name. To add screenshots to an existing run instead (one opened earlier, or by an SDK in CI), pass its runId; a runId the project does not have is an error and opens nothing. branch defaults to 'master', as in the Wopee.io SDKs.";

export const wopeeStartVisualRun = {
  name: ToolName.WOPEE_START_VISUAL_RUN,
  config: {
    title: "Start a visual run",
    description: `Open a visual testing run in Wopee.io Commander, the first of three steps: wopee_start_visual_run, then wopee_check_visual for each screenshot, then wopee_finish_visual_run. Returns runId, which the other two take. ${ABOUT_RUNS} Uses WOPEE_PROJECT_UUID.`,
    remoteDescription: `Open a visual testing run in Wopee.io Commander, for screenshots you have as PNG files. Needs a shell that can run curl, because this server cannot read your files. The steps: wopee_start_visual_run; for each screenshot, upload the file with the returned upload.command, then call wopee_check_visual with its index; then wopee_finish_visual_run. Returns runId and upload: the command, one credential for the whole run and expiresAt, the exact time uploads end, one hour ahead. ${ABOUT_RUNS} Joining a run also returns a new credential.`,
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
      const remote = getConfig().WOPEE_REMOTE;
      const variables = createStartVisualRunInput(input, projectUuid);

      // Opening a run must not run twice; joining one may.
      const result = await withRetry(
        () =>
          requestClient<{ createIntegrationSuite: IntegrationSuite | null }>(
            remote ? CreateIntegrationSuiteWithUpload : CreateIntegrationSuite,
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

      if (remote && !run.uploadWindow)
        return textResult(
          `Run ${run.uuid} is open, but this Wopee.io instance does not accept uploads, so no screenshot can be checked over this connection. Close it with wopee_finish_visual_run. The local wopee-mcp server checks files without an upload.`,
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
            ...(run.uploadWindow
              ? {
                  upload: describeUpload(run.uploadWindow),
                  next: "For each screenshot, upload the file, then call wopee_check_visual with runId and its index. Then call wopee_finish_visual_run with runId.",
                }
              : {
                  next: "Pass runId to wopee_check_visual for each screenshot, then to wopee_finish_visual_run.",
                }),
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
