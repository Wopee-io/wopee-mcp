import { z } from "zod";
import {
  SuiteAnalysisConfigSchema,
  AdditionalVariableSchema,
  CookiesPreference,
} from "../shared/schemas.js";
import { COMMANDER_VARIABLES } from "../shared/secretVariables.js";

enum RerunMode {
  FULL = "FULL",
  CRAWLING = "CRAWLING",
}

const RerunOptionsSchema = z.object({
  suiteUuid: z.string().min(1, "Suite UUID is required"),
  analysisIdentifier: z.string().min(1, "Analysis identifier is required"),
  mode: z.enum(RerunMode),
});

export const DispatchAnalysisInputSchema = z.object({
  projectUuid: z.string().min(1, "Project UUID is required"),
  suiteAnalysisConfig: SuiteAnalysisConfigSchema,
  rerun: RerunOptionsSchema.nullable().default(null),
});

const WopeeRerunOptionsSchema = z.object({
  suiteUuid: z
    .string()
    .min(1, "Suite UUID is required")
    .describe("UUID of the existing suite to rerun."),
  analysisIdentifier: z
    .string()
    .min(1, "Analysis identifier is required")
    .describe("Analysis identifier of the existing suite to rerun."),
  mode: z
    .enum(RerunMode)
    .describe(
      "Rerun mode: FULL reruns the entire analysis (crawling + analysis), CRAWLING reruns only the crawling phase.",
    ),
});

const STARTING_URL =
  "Full URL the crawl starts from, e.g. a preview or staging deployment. Default: the app URL in the project settings. It must be reachable from the internet: localhost and private addresses are not.";

export const WopeeDispatchAnalysisInputSchema = z.object({
  startingUrl: z
    .string()
    .regex(/^https?:\/\/\S+$/i, "Must be a full URL starting with http:// or https://")
    .nullish()
    .describe(STARTING_URL),
  cookiesPreference: z
    .enum(CookiesPreference)
    .nullish()
    .describe(
      "What to do with a cookie consent banner: ACCEPT_ALL, DECLINE_ALL or IGNORE. Default: the agent decides.",
    ),
  additionalInstructions: z
    .string()
    .nullish()
    .describe("Additional instructions for the agent"),
  additionalVariables: z
    .array(AdditionalVariableSchema)
    .nullish()
    .describe(
      "Additional environment variables for the analysis. Each variable needs a key (uppercase, e.g. BASE_URL) and a non-empty value.",
    ),
  rerun: WopeeRerunOptionsSchema.nullish().describe(
    "If provided, reruns an existing analysis suite instead of creating a new one. Requires suiteUuid, analysisIdentifier, and mode.",
  ),
});

/** The same input over a remote connection, which takes no secret values. */
export const WopeeDispatchAnalysisRemoteInputSchema =
  WopeeDispatchAnalysisInputSchema.extend({
    startingUrl: WopeeDispatchAnalysisInputSchema.shape.startingUrl.describe(
      `${STARTING_URL} A URL with a password in it (https://user:password@…) is refused.`,
    ),
    additionalInstructions: z
      .string()
      .nullish()
      .describe(
        "Additional instructions for the agent. Never a password or other secret value.",
      ),
    additionalVariables: z
      .array(AdditionalVariableSchema)
      .nullish()
      .describe(
        `Additional environment variables for the analysis, non-secret values only. Each variable needs a key (uppercase, e.g. BASE_URL) and a non-empty value. A password, API key, token or one-time code is refused by its variable name: the user sets it in ${COMMANDER_VARIABLES}.`,
      ),
  });

export type DispatchAnalysisInput = z.infer<typeof DispatchAnalysisInputSchema>;
export type WopeeDispatchAnalysisInput = z.infer<
  typeof WopeeDispatchAnalysisInputSchema
>;
