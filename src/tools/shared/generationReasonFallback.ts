// Reads that select fields an older API does not have yet (an analysis section's `reason`, the
// suite's crawl verdict `agentReportStatus`), kept working against it. No runtime imports (loads
// under `node --test`).
//
// GraphQL validates a whole query before running it: one unknown field and the server answers
// with nothing but "Cannot query field ...". The MCP ships on its own schedule (npm, hosted
// deployments) and can reach an API that has not added these fields yet, so the read retries once
// without the fields the API named instead of failing the tool.

const NEWER_FIELDS = [
  { field: "reason", type: "GenerationState" },
  { field: "agentReportStatus", type: "FetchAnalysisSuiteResponse" },
];

/** The query with every selection of the given fields removed. */
export function withoutFields(query: string, fields: string[]): string {
  return fields.reduce(
    (q, field) => q.replace(new RegExp(`^[ \\t]*${field}[ \\t]*\\r?\\n`, "gm"), ""),
    query,
  );
}

/** The query with every section's `reason` selection removed. */
export function withoutGenerationReason(query: string): string {
  return withoutFields(query, ["reason"]);
}

/** The newer fields the API rejected the query for, if that is why it failed. */
export function unknownNewerFields(error: unknown): string[] {
  const message = error instanceof Error ? error.message : String(error ?? "");
  return NEWER_FIELDS.filter(({ field, type }) =>
    new RegExp(`cannot query field\\s+["']?${field}["']?\\s+on type\\s+["']?${type}`, "i").test(message),
  ).map(({ field }) => field);
}

/** Whether the API rejected the query because it does not know `GenerationState.reason`. */
export function isUnknownGenerationReason(error: unknown): boolean {
  return unknownNewerFields(error).includes("reason");
}

/** Runs `query`, and once more without the newer fields the API says it does not know. */
export async function requestWithGenerationReason<T>(
  request: (query: string, variables: Record<string, unknown>) => Promise<T>,
  query: string,
  variables: Record<string, unknown>,
): Promise<T> {
  try {
    return await request(query, variables);
  } catch (error) {
    const fields = unknownNewerFields(error);
    if (fields.length === 0) throw error;
    return await request(withoutFields(query, fields), variables);
  }
}
