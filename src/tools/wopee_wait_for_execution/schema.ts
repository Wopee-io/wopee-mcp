import { z } from "zod";
import { MAX_TIMEOUT_SECONDS, TIMEOUT_DESCRIPTION } from "../shared/waitLimits.js";

export const WopeeWaitForExecutionInputSchema = z.object({
  suiteUuid: z
    .string()
    .min(1, "Suite UUID is required")
    .describe(
      "UUID of the analysis suite the runs belong to: the analysisSuiteUuid that wopee_dispatch_agent printed, not a run's own suiteUuid",
    ),
  executedTestCaseUuids: z
    .array(z.string().min(1))
    .optional()
    .describe(
      "The executedTestCaseUuids that wopee_dispatch_agent returned. Omit to wait for every run of the suite that is still in progress",
    ),
  analysisIdentifier: z
    .string()
    .optional()
    .describe(
      "Analysis identifier of the suite (ex. A068), to narrow the runs read",
    ),
  timeoutSeconds: z
    .number()
    .int()
    .min(5)
    .max(MAX_TIMEOUT_SECONDS)
    .optional()
    .describe(TIMEOUT_DESCRIPTION),
});

export type WopeeWaitForExecutionInput = z.infer<
  typeof WopeeWaitForExecutionInputSchema
>;
