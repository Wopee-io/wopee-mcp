import { z } from "zod";

// Claude allows 240 s per tool call; ChatGPT is reported to give up at about 60 s. The default
// returns well inside both, and a caller that knows its client allows more may ask for up to 200 s.
export const DEFAULT_TIMEOUT_SECONDS = 50;
export const MAX_TIMEOUT_SECONDS = 200;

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
    .describe(
      `How long to wait before returning "still running" (default ${DEFAULT_TIMEOUT_SECONDS}, max ${MAX_TIMEOUT_SECONDS}). Keep it under your client's tool-call limit`,
    ),
});

export type WopeeWaitForExecutionInput = z.infer<
  typeof WopeeWaitForExecutionInputSchema
>;
