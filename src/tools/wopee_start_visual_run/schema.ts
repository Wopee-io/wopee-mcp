import { z } from "zod";

export const WopeeStartVisualRunInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1)
    .describe(
      "Name of the run, e.g. 'Checkout page'. The date, time and 4 random characters are appended, so every start opens a new run in Commander.",
    ),
  branch: z
    .string()
    .trim()
    .min(1)
    .optional()
    .describe(
      "Branch the run belongs to; default 'master', as in the Wopee.io SDKs (WOPEE_BRANCH_NAME). Screenshots compare with this branch's baselines unless wopee_check_visual gets a baselineBranch.",
    ),
  runId: z
    .string()
    .trim()
    .min(1)
    .optional()
    .describe(
      "Join this existing run instead of opening a new one: a runId from an earlier start, or the suite UUID of a run an SDK opened (WOPEE_SUITE_UUID). The run keeps its own name and branch.",
    ),
});

export type WopeeStartVisualRunInput = z.infer<
  typeof WopeeStartVisualRunInputSchema
>;
