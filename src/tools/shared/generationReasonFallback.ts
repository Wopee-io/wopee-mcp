// Reads that select `reason` on an analysis section, kept working against an API that predates the
// field. No runtime imports (loads under `node --test`).
//
// GraphQL validates a whole query before running it: one unknown field and the server answers
// with nothing but "Cannot query field ...". The MCP ships on its own schedule (npm, hosted
// deployments) and can reach an API that has not added `reason` yet, so the read retries once
// without it instead of failing the tool.

/** The query with every section's `reason` selection removed. */
export function withoutGenerationReason(query: string): string {
  return query.replace(/^[ \t]*reason[ \t]*\r?\n/gm, "");
}

/** Whether the API rejected the query because it does not know `GenerationState.reason`. */
export function isUnknownGenerationReason(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error ?? "");
  return /cannot query field\s+["']?reason["']?\s+on type\s+["']?GenerationState/i.test(
    message,
  );
}

/** Runs `query`, and once more without `reason` when the API does not know the field. */
export async function requestWithGenerationReason<T>(
  request: (query: string, variables: Record<string, unknown>) => Promise<T>,
  query: string,
  variables: Record<string, unknown>,
): Promise<T> {
  try {
    return await request(query, variables);
  } catch (error) {
    if (!isUnknownGenerationReason(error)) throw error;
    return await request(withoutGenerationReason(query), variables);
  }
}
