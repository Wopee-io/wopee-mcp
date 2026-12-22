import { createHash } from "node:crypto";
import type {
  WopeeCheckVisualInput,
  WopeeCheckVisualRemoteInput,
} from "./schema.js";

export type StepTarget = { projectUuid: string; scenarioUuid: string };

/** What is compared, with what and how: everything but the screenshot itself. */
const stepSettings = (
  input: WopeeCheckVisualInput | WopeeCheckVisualRemoteInput,
  { projectUuid, scenarioUuid }: StepTarget,
) => ({
  projectUuid,
  scenarioUuid,
  stepName: input.step,
  trackName: input.trackName ?? `${input.scenario}-${input.step}`,
  baselineBranchName: input.baselineBranch,
  os: input.os,
  browser: input.browser,
  device: input.device,
  viewport: input.viewport,
  customTags: input.customTags,
  comment: input.comment,
  pixelToPixelDiffTolerance: input.tolerance,
  ignoreAreas: input.ignoreAreas,
});

/**
 * Variables for createIntegrationStep, with an idempotencyKey so a retried call replays the first
 * answer instead of creating a second checkpoint. The key hashes every input: the api takes a
 * client key as the call's whole identity, so a key over fewer fields would replay the old answer
 * for a re-check that changed only the tolerance or the ignore areas.
 */
export const createCheckVisualStepInput = (
  input: WopeeCheckVisualInput,
  {
    imageBase64,
    pageContentBase64,
    ...target
  }: StepTarget & { imageBase64: string; pageContentBase64?: string },
) => {
  const step = {
    ...stepSettings(input, target),
    imageBase64,
    pageContentBase64,
  };
  const idempotencyKey = `wopee-mcp:${createHash("sha256").update(JSON.stringify(step)).digest("hex")}`;
  return { ...step, idempotencyKey };
};

/**
 * The same variables for a screenshot uploaded to the run. No idempotencyKey: only the api knows
 * the uploaded bytes, and it derives the key from them.
 */
export const createUploadedCheckStepInput = (
  input: WopeeCheckVisualRemoteInput,
  target: StepTarget,
) => ({
  ...stepSettings(input, target),
  imageUploadIndex: input.index,
  pageContentUploadIndex: input.withHtml ? input.index : undefined,
});
