import { requestClient } from "../../utils/requestClient.js";
import { withRetry } from "../../utils/withRetry.js";
import { getConfig } from "../../utils/getConfig.js";
import { _parseError, textResult } from "../shared/helpers.js";
import {
  COMMANDER_VARIABLES,
  secretKeys,
  secretsRefusal,
} from "../shared/secretVariables.js";
import { projectUrl } from "../shared/commanderLinks.js";
import { ToolName, VariableLevel } from "../shared/types.js";
import {
  UpdateProjectVariables,
  UpdateSuiteVariables,
} from "../shared/gql-queries.js";
import {
  createUpdateProjectVariablesInput,
  createUpdateSuiteVariablesInput,
} from "./factory.js";
import {
  WopeeUpdateVariablesInput,
  WopeeUpdateVariablesInputSchema,
  WopeeUpdateVariablesRemoteInputSchema,
} from "./schema.js";

const DESCRIPTION =
  "Upsert the run-time variables (additionalVariables) that drive analysis/agent runs, at either level. level: PROJECT writes the project-level variables (the connected project); level: ANALYSIS writes a specific analysis suite's variables and requires suiteUuid. Merge semantics: keys in variables[] are added or overwritten, existing keys not listed are preserved. Keys must be uppercase (e.g. BASE_URL); the server re-sanitizes and drops invalid keys. Returns a confirmation on success.";

export const wopeeUpdateVariables = {
  name: ToolName.WOPEE_UPDATE_VARIABLES,
  config: {
    title: "Update run variables",
    description: DESCRIPTION,
    inputSchema: WopeeUpdateVariablesInputSchema.shape,
    remoteDescription: `${DESCRIPTION} For non-secret values only, such as a URL or a locale: a password, API key, token or one-time code is refused by its variable name. Never ask for one in the chat; the user sets it in ${COMMANDER_VARIABLES}.`,
    remoteInputSchema: WopeeUpdateVariablesRemoteInputSchema.shape,
  },
  handler: async (input: WopeeUpdateVariablesInput) => {
    try {
      const { level, suiteUuid } = input;

      if (level === VariableLevel.ANALYSIS && !suiteUuid)
        return textResult("suiteUuid is required when level is ANALYSIS");

      const secrets = getConfig().WOPEE_REMOTE
        ? secretKeys(input.variables)
        : [];
      if (secrets.length > 0) {
        const refusal = secretsRefusal(secrets, {
          projectUrl: await projectUrl(),
          suiteUuid: level === VariableLevel.ANALYSIS ? suiteUuid : null,
        });
        return textResult(refusal, true);
      }

      if (level === VariableLevel.ANALYSIS) {
        const result = await withRetry(() =>
          requestClient<{ updateSuiteVariables: boolean }>(
            UpdateSuiteVariables,
            createUpdateSuiteVariablesInput(input),
          ),
        );

        if (!result?.updateSuiteVariables)
          return textResult("Failed to update suite variables");

        return textResult("Suite variables updated successfully");
      }

      const result = await withRetry(() =>
        requestClient<{ updateProjectVariables: boolean }>(
          UpdateProjectVariables,
          createUpdateProjectVariablesInput(input),
        ),
      );

      if (!result?.updateProjectVariables)
        return textResult("Failed to update project variables");

      return textResult("Project variables updated successfully");
    } catch (error) {
      return _parseError(error);
    }
  },
};
