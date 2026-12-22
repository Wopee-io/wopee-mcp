import { z } from "zod";
import { MAX_TIMEOUT_SECONDS, TIMEOUT_DESCRIPTION } from "../shared/waitLimits.js";

export const WopeeWaitForAnalysisInputSchema = z.object({
  suiteUuid: z
    .string()
    .min(1, "Suite UUID is required")
    .describe("The Suite UUID that wopee_dispatch_analysis returned"),
  timeoutSeconds: z
    .number()
    .int()
    .min(5)
    .max(MAX_TIMEOUT_SECONDS)
    .optional()
    .describe(TIMEOUT_DESCRIPTION),
});

export type WopeeWaitForAnalysisInput = z.infer<
  typeof WopeeWaitForAnalysisInputSchema
>;
