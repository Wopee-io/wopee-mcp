import { z } from "zod";

export const WopeeFetchExecutedTestCasesInputSchema = z.object({
  suiteUuid: z
    .string()
    .min(1, "Suite UUID is required")
    .describe(
      "UUID of the analysis suite the runs belong to: a run's analysisSuiteUuid, not its own suiteUuid",
    ),
  analysisIdentifier: z
    .string()
    .optional()
    .describe(
      "Analysis identifier of the suite (ex. A068). Can be found in the analysis suite data.",
    ),
  executedTestCaseUuid: z
    .string()
    .min(1)
    .optional()
    .describe(
      "Return only this run (the executedTestCaseUuid from wopee_dispatch_agent or wopee_fetch_recent_executions), with its full agent report",
    ),
});

export const FetchExecutedTestCasesInputSchema = z.object({
  projectUuid: z.string().min(1, "Project UUID is required"),
  analysisSuiteUuid: z.string().min(1, "Suite UUID is required"),
  analysisIdentifier: z.string().optional(),
});

export type WopeeFetchExecutedTestCasesInput = z.infer<
  typeof WopeeFetchExecutedTestCasesInputSchema
>;
export type FetchExecutedTestCasesInput = z.infer<
  typeof FetchExecutedTestCasesInputSchema
>;
