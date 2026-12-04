// What the agent gets back for one checked screenshot.
import { VISUAL_STATUS_MEANING } from "../shared/visualStatus.js";

export interface IntegrationStep {
  id: string | null;
  trackName: string | null;
  stepName: string | null;
  status: string | null;
  diffPercent: number | null;
  pixelToPixelDiffTolerance: number | null;
  branchName: string | null;
  baselineBranchName: string | null;
  url: string | null;
}

/** The checkpoint the api answered, with what its status means. */
export const formatCheckResult = (step: IntegrationStep) => ({
  status: step.status,
  meaning: (step.status && VISUAL_STATUS_MEANING[step.status]) ?? null,
  diffPercent: step.diffPercent,
  tolerance: step.pixelToPixelDiffTolerance,
  checkpointId: step.id,
  url: step.url,
  trackName: step.trackName,
  branch: step.branchName,
  baselineBranch: step.baselineBranchName,
});
