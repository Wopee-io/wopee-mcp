import { requireProjectUuid } from "../../utils/getConfig.js";
import type {
  DispatchAnalysisInput,
  WopeeDispatchAnalysisInput,
} from "./schema.js";

export const createDispatchAnalysisInput = (
  input: WopeeDispatchAnalysisInput,
): DispatchAnalysisInput => {
  const WOPEE_PROJECT_UUID = requireProjectUuid();

  return {
    projectUuid: WOPEE_PROJECT_UUID,
    suiteAnalysisConfig: {
      startingUrl: input.startingUrl ?? null,
      username: input.username ?? null,
      password: input.password ?? null,
      cookiesPreference: input.cookiesPreference ?? null,
      additionalInstructions: input.additionalInstructions ?? null,
      additionalVariables: input.additionalVariables?.length
        ? JSON.stringify(input.additionalVariables)
        : null,
    },
    rerun: input.rerun ?? null,
    // As Commander starts it: only an interactive crawl can be the free first one.
    interactive: true,
  };
};
