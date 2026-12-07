// Naming a new analysis: createBlankAnalysisSuite's optional `name`, which an older API does not
// know. No runtime imports (loads under `node --test`).

/** The create mutation with the `name` argument added. */
export function withSuiteName(query: string): string {
  const named = query
    .replace("($projectUuid: ID!)", "($projectUuid: ID!, $name: String)")
    .replace("(projectUuid: $projectUuid)", "(projectUuid: $projectUuid, name: $name)");
  if (!named.includes("name: $name")) throw new Error("The create mutation has no projectUuid argument to extend.");
  return named;
}

/** Whether the API rejected the mutation because createBlankAnalysisSuite takes no name yet. */
export function isUnknownNameArgument(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error ?? "");
  return /unknown argument\s+["']?name["']?\s+on field\s+["']?(Mutation\.)?createBlankAnalysisSuite/i.test(
    message,
  );
}

export const NAME_NOT_SUPPORTED =
  'This Wopee.io API cannot name a new analysis yet, so nothing was created. Call wopee_create_blank_suite again without a name to get "Analysis - A0xx", or rename the analysis in Commander.';
