// The text wopee_fetch_executed_test_cases returns.
import type { FetchExecutedTestCasesResponse } from "../shared/types.js";
import {
  EVIDENCE_NOTE,
  hasEvidence,
  withEvidence,
  type RunEvidenceByUuid,
} from "../shared/runEvidence.js";
import { parseVerdictIntegrity } from "../shared/verdictIntegrity.js";
import type { WopeeFetchExecutedTestCasesInput } from "./schema.js";

// The mistake behind most empty results: a run's own suiteUuid passed where its analysis suite
// is meant.
const SUITE_HINT =
  "suiteUuid must be the run's analysisSuiteUuid (wopee_fetch_recent_executions and wopee_dispatch_agent print it), not the run's own suiteUuid.";

export function formatExecutedTestCases(
  groups: FetchExecutedTestCasesResponse[],
  {
    suiteUuid,
    analysisIdentifier,
    executedTestCaseUuid,
  }: WopeeFetchExecutedTestCasesInput,
  evidence: RunEvidenceByUuid = new Map(),
): string {
  const selected = groups
    .map((group) => ({
      ...group,
      executedTestCases: group.executedTestCases
        .filter(
          (run) => !executedTestCaseUuid || run.uuid === executedTestCaseUuid,
        )
        // The gates' JSON, parsed, so the reader sees which gate disagreed and why.
        .map((run) => ({
          ...withEvidence(run, evidence),
          verdictIntegrity: parseVerdictIntegrity(run.verdictIntegrity),
        })),
    }))
    .filter((group) => group.executedTestCases.length > 0);

  if (selected.length > 0) {
    const json = JSON.stringify(selected, null, 2);
    const shown = selected.flatMap((group) =>
      group.executedTestCases.map((run) => run.uuid),
    );
    return hasEvidence(shown, evidence) ? `${json}\n\n${EVIDENCE_NOTE}` : json;
  }

  // A wrong analysisIdentifier empties the result too, so name it alongside the suite.
  const scope = `analysis suite ${suiteUuid}${analysisIdentifier ? ` (${analysisIdentifier})` : ""}`;
  if (executedTestCaseUuid)
    return `No run with executedTestCaseUuid ${executedTestCaseUuid} in ${scope}. ${SUITE_HINT}`;
  return `No executed test cases found for ${scope}. If a run was dispatched, check that ${SUITE_HINT}`;
}
