import { requireProjectUuid } from "../../utils/getConfig.js";
import { requestClient } from "../../utils/requestClient.js";
import { FetchRunEvidence } from "./gql-queries.js";
import {
  evidenceUuids,
  type RunEvidence,
  type RunEvidenceByUuid,
} from "./runEvidence.js";

// The links are an extra: a slow answer must not hold the results back.
const TIMEOUT_MS = 15_000;

/**
 * The run and screenshot links of the given runs. Best effort: an api without the query (an
 * instance not yet updated), or any failure, gives none, and the results go out as before.
 */
export async function loadRunEvidence(
  runs: { uuid: string; executionStatus: string; updatedAt?: string }[],
): Promise<RunEvidenceByUuid> {
  const executedTestCaseUuids = evidenceUuids(runs);
  if (executedTestCaseUuids.length === 0) return new Map();
  try {
    const result = await requestClient<{ fetchRunEvidence: RunEvidence[] }>(
      FetchRunEvidence,
      { projectUuid: requireProjectUuid(), executedTestCaseUuids },
      { timeoutMs: TIMEOUT_MS },
    );
    return new Map(
      (result?.fetchRunEvidence ?? []).map((row) => [
        row.executedTestCaseUuid,
        row,
      ]),
    );
  } catch {
    return new Map();
  }
}
