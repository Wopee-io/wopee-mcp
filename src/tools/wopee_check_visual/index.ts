import { requireProjectUuid, workspaceFolders } from "../../utils/getConfig.js";
import { requestClient, RequestError } from "../../utils/requestClient.js";
import { withRetry } from "../../utils/withRetry.js";
import {
  isPng,
  readWorkspaceFile,
  WorkspaceFileError,
} from "../../utils/workspaceFile.js";
import { _parseError, textResult } from "../shared/helpers.js";
import {
  CreateIntegrationScenario,
  CreateIntegrationStep,
} from "../shared/gql-queries.js";
import { ToolName } from "../shared/types.js";
import { VISUAL_STATUS_GUIDE } from "../shared/visualStatus.js";
import {
  createCheckVisualStepInput,
  createUploadedCheckStepInput,
  StepTarget,
} from "./factory.js";
import { formatCheckResult, IntegrationStep } from "./format.js";
import {
  DEFAULT_CHECK_TIMEOUT_MS,
  WopeeCheckVisualInput,
  WopeeCheckVisualInputSchema,
  WopeeCheckVisualRemoteInput,
  WopeeCheckVisualRemoteInputSchema,
} from "./schema.js";

// Well under the api's request body limit once base64 adds a third.
const MAX_IMAGE_BYTES = 25 * 1024 * 1024;
const MAX_HTML_BYTES = 10 * 1024 * 1024;

/**
 * One retry, and only after an answer that proves nothing was done or a connection that dropped
 * before the api answered. A timeout is not retried: the api may still be comparing, and two full
 * waits would outlast the client. A 5xx is not retried either, as in the SDKs.
 */
const retriesCheck = (error: RequestError) =>
  error.code === "RATE_LIMITED" ||
  (error.code === "NETWORK_ERROR" && !error.timedOut);

const readBytes = async (path: string, maxBytes: number) =>
  (await readWorkspaceFile(path, { folders: workspaceFolders(), maxBytes }))
    .bytes;

/** The screenshot (and page HTML) as the api takes it: read here, or named by its upload index. */
async function readScreenshot(
  input: WopeeCheckVisualInput | WopeeCheckVisualRemoteInput,
) {
  if ("index" in input)
    return (target: StepTarget) =>
      createUploadedCheckStepInput(input, target);

  const image = await readBytes(input.imagePath, MAX_IMAGE_BYTES);
  if (!isPng(image)) {
    throw new WorkspaceFileError(
      `${input.imagePath} is not a PNG file. Save the screenshot as PNG and check it again.`,
    );
  }
  const html = input.htmlPath
    ? await readBytes(input.htmlPath, MAX_HTML_BYTES)
    : undefined;
  return (target: StepTarget) =>
    createCheckVisualStepInput(input, {
      ...target,
      imageBase64: image.toString("base64"),
      pageContentBase64: html?.toString("base64"),
    });
}

const AFTER_CHECK = `Returns status, meaning, diffPercent, checkpointId and url, the Commander link to the screenshot. Report the status as its meaning says: ${VISUAL_STATUS_GUIDE} Screenshots taken on this machine rarely match baselines taken on CI runners (fonts and rendering differ), so compare local screenshots with local baselines. Repeating a call with the same inputs within 10 minutes returns the first answer instead of comparing again; to compare the same screenshot again, check it in a new run.`;

export const wopeeCheckVisual = {
  name: ToolName.WOPEE_CHECK_VISUAL,
  config: {
    title: "Check a screenshot visually",
    description: `Compare a PNG screenshot from the workspace with its baseline in Wopee.io Commander, in a run opened by wopee_start_visual_run. The image (and the page HTML, when htmlPath is given) is uploaded to Wopee.io. ${AFTER_CHECK}`,
    inputSchema: WopeeCheckVisualInputSchema.shape,
    remoteDescription: `Compare a PNG screenshot with its baseline in Wopee.io Commander, in a run opened by wopee_start_visual_run. This server cannot read your files: first upload the PNG to the run under an index of your choice, with the command wopee_start_visual_run returned, then call this with the same index. An upload that is refused says why; do not call this for it. ${AFTER_CHECK}`,
    remoteInputSchema: WopeeCheckVisualRemoteInputSchema.shape,
  },
  handler: async (
    input: WopeeCheckVisualInput | WopeeCheckVisualRemoteInput,
  ) => {
    try {
      const projectUuid = requireProjectUuid();

      const createStepInput = await readScreenshot(input);

      // The api reuses a scenario of the same name in the run, so this may repeat.
      const scenarioResult = await withRetry(() =>
        requestClient<{ createIntegrationScenario: { uuid: string } | null }>(
          CreateIntegrationScenario,
          { projectUuid, suiteUuid: input.runId, name: input.scenario },
        ),
      );
      const scenarioUuid = scenarioResult?.createIntegrationScenario?.uuid;
      if (!scenarioUuid)
        return textResult(
          "Failed to open the scenario in the run: no data returned",
          true,
        );

      const stepInput = createStepInput({ projectUuid, scenarioUuid });
      const result = await withRetry(
        () =>
          requestClient<{ createIntegrationStep: IntegrationStep | null }>(
            CreateIntegrationStep,
            { input: stepInput },
            { timeoutMs: input.timeoutMs ?? DEFAULT_CHECK_TIMEOUT_MS },
          ),
        { maxRetries: 1, retryIf: retriesCheck },
      );

      const step = result?.createIntegrationStep;
      if (!step)
        return textResult(
          "Failed to check the screenshot: no data returned",
          true,
        );

      return textResult(JSON.stringify(formatCheckResult(step), null, 2));
    } catch (error) {
      return _parseError(error);
    }
  },
};
