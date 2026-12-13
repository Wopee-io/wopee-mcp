// The links a results tool adds to each run so the result can be shown outside Commander: on a
// ticket, in a pull request, in a chat (backlog#5207). Kept free of enum imports and I/O so
// `node --test` (strip-only TS) can cover it; the call itself is in loadRunEvidence.ts.

export type RunEvidence = {
  executedTestCaseUuid: string;
  runUrl: string | null;
  failingStep: { name: string; source: string } | null;
  screenshotUrl: string | null;
  screenshotCaption: string | null;
  screenshotExpiresAt: string | null;
};

export type RunEvidenceByUuid = ReadonlyMap<string, RunEvidence>;

/** The api answers for at most this many runs per call. */
export const MAX_EVIDENCE_RUNS = 20;

type RunRef = { uuid: string; executionStatus: string; updatedAt?: string };

const finished = (run: RunRef) =>
  run.executionStatus !== "IN_PROGRESS" && run.executionStatus !== "IN_QUEUE";

/**
 * Which runs to ask evidence for when there are more than one call takes: finished runs before
 * running ones (a running run has no screenshot yet), newest first.
 */
export function evidenceUuids(runs: RunRef[]): string[] {
  const newestFirst = (a: RunRef, b: RunRef) =>
    (b.updatedAt ?? "").localeCompare(a.updatedAt ?? "");
  const ordered = [
    ...runs.filter(finished).sort(newestFirst),
    ...runs.filter((run) => !finished(run)).sort(newestFirst),
  ];
  return [...new Set(ordered.map((run) => run.uuid))].slice(
    0,
    MAX_EVIDENCE_RUNS,
  );
}

/** The run with its links. Only what the api returned is added, so a run without evidence is unchanged. */
export function withEvidence<T extends { uuid: string }>(
  run: T,
  evidence: RunEvidenceByUuid,
): T & Partial<Omit<RunEvidence, "executedTestCaseUuid">> {
  const found = evidence.get(run.uuid);
  if (!found) return run;
  return {
    ...run,
    ...(found.runUrl && { runUrl: found.runUrl }),
    ...(found.failingStep && { failingStep: found.failingStep }),
    ...(found.screenshotUrl && {
      screenshotUrl: found.screenshotUrl,
      screenshotCaption: found.screenshotCaption,
      screenshotExpiresAt: found.screenshotExpiresAt,
    }),
  };
}

/** The same links as text lines, for the tools that answer in text. */
export function evidenceLines(
  uuid: string,
  evidence: RunEvidenceByUuid,
): string[] {
  const found = evidence.get(uuid);
  if (!found) return [];
  return [
    ...(found.runUrl ? [`runUrl: ${found.runUrl}`] : []),
    ...(found.failingStep ? [`failingStep: ${found.failingStep.name}`] : []),
    ...(found.screenshotUrl
      ? [
          `screenshotUrl: ${found.screenshotUrl} (expires ${found.screenshotExpiresAt})`,
        ]
      : []),
  ];
}

/** What a reader must know before posting the links. Shown once per answer that carries any. */
export const EVIDENCE_NOTE =
  "runUrl opens the run in Commander for a signed-in member of the project. screenshotUrl is a JPEG of the failing step (or of the last screen the run reached) that opens with no login until screenshotExpiresAt, about 1 hour after this answer: anyone with the link sees it until then. Use it now: show it in the chat, or download it and upload the file to the ticket (or attach it by URL where the tracker copies the file). Do not paste the bare link into a comment as the evidence, because it stops working after the hour; runUrl is the link that lasts. Call this tool again for a fresh link.";

export function hasEvidence(
  uuids: Iterable<string>,
  evidence: RunEvidenceByUuid,
): boolean {
  for (const uuid of uuids) if (evidence.has(uuid)) return true;
  return false;
}
