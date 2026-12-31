import { getConfig, requireProjectUuid } from "../../utils/getConfig.js";
import { requestClient } from "../../utils/requestClient.js";
import { _parseError } from "../shared/helpers.js";
import { maskVariablesJson } from "../shared/secretVariables.js";
import { ToolName, VariableLevel } from "../shared/types.js";
import {
  FetchProjectVariables,
  FetchSuiteVariables,
} from "../shared/gql-queries.js";
import {
  WopeeFetchVariablesInput,
  WopeeFetchVariablesInputSchema,
} from "./schema.js";

const textResult = (text: string) => ({
  content: [{ type: "text" as const, text }],
});

/** The variables as the api returns them; a remote connection gets no password inside a URL either. */
const variablesResult = (json: string | null | undefined) =>
  textResult(getConfig().WOPEE_REMOTE ? maskVariablesJson(json ?? "[]") : (json ?? "[]"));

export const wopeeFetchVariables = {
  name: ToolName.WOPEE_FETCH_VARIABLES,
  config: {
    title: "Read run variables",
    description:
      "Read the run-time variables (additionalVariables) that drive analysis/agent runs, at either level. level: PROJECT returns the project-level variables (the connected project); level: ANALYSIS returns a specific analysis suite's variables and requires suiteUuid, including the analysis' own TESTING_USERNAME, TESTING_PASSWORD, WOPEE_DEVICE and WOPEE_BROWSER when its settings set them; each overrides the project variable of the same key for that analysis. Read-only. Returns a JSON string array of { key, value, sourceType } entries, or [] when none are set; secret values (e.g. passwords) read as \"***\". Use wopee_fetch_analysis_suites to discover suite UUIDs.",
    inputSchema: WopeeFetchVariablesInputSchema.shape,
  },
  handler: async (input: WopeeFetchVariablesInput) => {
    try {
      const { level, suiteUuid } = input;

      if (level === VariableLevel.ANALYSIS) {
        if (!suiteUuid)
          return textResult("suiteUuid is required when level is ANALYSIS");

        const result = await requestClient<{
          fetchSuiteVariables: string | null;
        }>(FetchSuiteVariables, { suiteUuid });

        return variablesResult(result?.fetchSuiteVariables);
      }

      const WOPEE_PROJECT_UUID = requireProjectUuid();

      const result = await requestClient<{
        fetchProjectVariables: string | null;
      }>(FetchProjectVariables, { projectUuid: WOPEE_PROJECT_UUID });

      return variablesResult(result?.fetchProjectVariables);
    } catch (error) {
      return _parseError(error);
    }
  },
};
