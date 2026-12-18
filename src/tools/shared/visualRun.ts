// Reading one run without closing it, for the tools that need to know a run before they act on it.
import { requestClient, RequestError } from "../../utils/requestClient.js";
import { withRetry } from "../../utils/withRetry.js";
import { FetchIntegrationSuite } from "./gql-queries.js";

export interface VisualRun {
  uuid: string;
  name: string | null;
  branchName: string | null;
  suiteRunningStatus: string | null;
  passRate: number | null;
  createdAt: string | null;
  updatedAt: string | null;
}

/** An api released before a run could be read by its id names the missing field. */
export const isMissingRunQuery = (message: string): boolean =>
  /Cannot query field "fetchIntegrationSuite"/.test(message);

/**
 * The project's run with this id; null when it has none, and undefined when this api cannot
 * read a run by id at all.
 */
export async function findVisualRun(
  projectUuid: string,
  runId: string,
): Promise<VisualRun | null | undefined> {
  try {
    const result = await withRetry(() =>
      requestClient<{ fetchIntegrationSuite: VisualRun | null }>(
        FetchIntegrationSuite,
        { projectUuid, suiteUuid: runId },
      ),
    );
    return result?.fetchIntegrationSuite ?? null;
  } catch (error) {
    if (error instanceof RequestError && isMissingRunQuery(error.message))
      return undefined;
    throw error;
  }
}

export const noSuchRun = (runId: string) =>
  `This project has no run ${runId}. Check the runId: it is the one wopee_start_visual_run returned, or the suite UUID of a run in this project.`;
