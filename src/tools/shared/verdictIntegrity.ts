// The agent's verdict-integrity gates, as the api stores them on a run.
//
// Under REPORT_ONLY a gate never moves a verdict: a run a gate says should have failed is still
// stored PASSED. The api keeps what the gates concluded as `verdictIntegrity` (JSON:
// { shadowVerdict, gates: [{ gate, evidence }] }) and sets `integrityFlagged` when the gates'
// verdict differs from the stored one. Mirrors cmd/utils/verdictIntegrity.ts.
//
// Imports are type-only so this module has no runtime dependencies, which keeps it unit-testable
// under `node --test`.
import type { ExecutedTestCase } from "./types.js";

export type VerdictIntegrity = {
  /** The verdict the gates would have given. */
  shadowVerdict: string | null;
  gates: { gate: string; evidence: string | null }[];
};

/** The stored JSON, or null when it is absent or unreadable. Never throws. */
export function parseVerdictIntegrity(
  raw?: string | null,
): VerdictIntegrity | null {
  if (!raw) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== "object") return null;

  const { shadowVerdict, gates } = parsed as {
    shadowVerdict?: unknown;
    gates?: unknown;
  };
  return {
    shadowVerdict: typeof shadowVerdict === "string" ? shadowVerdict : null,
    gates: Array.isArray(gates)
      ? gates
          .filter(
            (g): g is { gate: string; evidence?: unknown } =>
              typeof g?.gate === "string",
          )
          .map(({ gate, evidence }) => ({
            gate,
            evidence: typeof evidence === "string" ? evidence : null,
          }))
      : [],
  };
}

/**
 * What a reader is told about a run the gates disagreed with: the gates' verdict, then one line
 * per gate with its evidence. Empty when the gates agreed, or the run predates them.
 */
export function verdictGateLines(
  run: Pick<ExecutedTestCase, "integrityFlagged" | "verdictIntegrity">,
): string[] {
  if (!run.integrityFlagged) return [];

  const integrity = parseVerdictIntegrity(run.verdictIntegrity);
  if (!integrity?.gates.length)
    return ["Verdict gate disagreed (no gate details were recorded)."];

  return [
    `Verdict gate disagreed (the gates' verdict: ${integrity.shadowVerdict ?? "unknown"}):`,
    ...integrity.gates.map(
      ({ gate, evidence }) => `- ${gate}${evidence ? `: ${evidence}` : ""}`,
    ),
  ];
}
