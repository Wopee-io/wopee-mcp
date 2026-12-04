import { createHash } from "node:crypto";
import type { WopeeCheckVisualInput } from "./schema.js";

/**
 * Variables for createIntegrationStep, with an idempotencyKey so a retried call replays the first
 * answer instead of creating a second checkpoint. The key hashes every input: the api takes a
 * client key as the call's whole identity, so a key over fewer fields would replay the old answer
 * for a re-check that changed only the tolerance or the ignore areas.
 */
export const createCheckVisualStepInput = (
  input: WopeeCheckVisualInput,
  {
    projectUuid,
    scenarioUuid,
    imageBase64,
    pageContentBase64,
  }: {
    projectUuid: string;
    scenarioUuid: string;
    imageBase64: string;
    pageContentBase64?: string;
  },
) => {
  const step = {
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
    imageBase64,
    pageContentBase64,
  };
  const idempotencyKey = `wopee-mcp:${createHash("sha256").update(JSON.stringify(step)).digest("hex")}`;
  return { ...step, idempotencyKey };
};
