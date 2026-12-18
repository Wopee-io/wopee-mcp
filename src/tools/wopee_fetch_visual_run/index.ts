import { z } from "zod";
import { requireProjectUuid } from "../../utils/getConfig.js";
import { _parseError, textResult } from "../shared/helpers.js";
import { ToolName } from "../shared/types.js";
import { findVisualRun, noSuchRun } from "../shared/visualRun.js";

const WopeeFetchVisualRunInputSchema = z.object({
  runId: z
    .string()
    .trim()
    .min(1)
    .describe("The runId wopee_start_visual_run returned."),
});

type WopeeFetchVisualRunInput = z.infer<typeof WopeeFetchVisualRunInputSchema>;

export const wopeeFetchVisualRun = {
  name: ToolName.WOPEE_FETCH_VISUAL_RUN,
  config: {
    title: "Read a visual run",
    description:
      "Read a visual run without closing it: its name, branch, status (IN_PROGRESS while open, FINISHED once closed) and passRate, the percent of its scenarios that pass, as Wopee.io Commander shows it. A scenario with a screenshot that still waits for review does not count as passing, and a run with no scenarios has passRate 0. Use it to see whether a run is still open before adding screenshots to it, or how it stands. It does not count steps by status: wopee_finish_visual_run returns those counts and the run's Commander link, and closes the run.",
    inputSchema: WopeeFetchVisualRunInputSchema.shape,
  },
  handler: async ({ runId }: WopeeFetchVisualRunInput) => {
    try {
      const run = await findVisualRun(requireProjectUuid(), runId);
      if (run === undefined)
        return textResult(
          "This Wopee.io api cannot read a run without closing it yet. wopee_finish_visual_run returns the run's counts and link, and closes the run.",
          true,
        );
      if (!run) return textResult(noSuchRun(runId), true);

      return textResult(
        JSON.stringify(
          {
            runId: run.uuid,
            name: run.name,
            branch: run.branchName,
            status: run.suiteRunningStatus,
            passRate: run.passRate,
            createdAt: run.createdAt,
            updatedAt: run.updatedAt,
          },
          null,
          2,
        ),
      );
    } catch (error) {
      return _parseError(error);
    }
  },
};
