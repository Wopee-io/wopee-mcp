// Polls a suite's runs until the selected ones have finished or the time is up. Kept free of
// enum imports and I/O so `node --test` (strip-only TS) can cover it.

export type RunState = { uuid: string; executionStatus: string };

export type WaitOutcome<T extends RunState> =
  | { kind: "finished"; runs: T[]; waitedMs: number }
  | { kind: "running"; runs: T[]; waitedMs: number }
  | { kind: "none"; waitedMs: number };

export interface WaitDeps<T extends RunState> {
  fetchRuns: () => Promise<T[]>;
  now: () => number;
  sleep: (ms: number) => Promise<void>;
  cancelled: () => boolean;
  /** Called on every check that finds a run still going. */
  onWaiting?: (waitedMs: number, runs: T[]) => void;
}

/** A run waiting for a free runner has not finished either. */
export const stillRunning = (run: RunState) =>
  run.executionStatus === "IN_QUEUE" || run.executionStatus === "IN_PROGRESS";

/**
 * Wait for `uuids`, or, when none are given, for the runs that are queued or in progress at the first read.
 * Returns as soon as all of them have finished, when the client cancels, or once `timeoutMs` is
 * spent (never sleeping past it).
 */
export async function waitForRuns<T extends RunState>(
  {
    uuids,
    timeoutMs,
    intervalMs,
  }: { uuids?: string[]; timeoutMs: number; intervalMs: number },
  { fetchRuns, now, sleep, cancelled, onWaiting }: WaitDeps<T>,
): Promise<WaitOutcome<T>> {
  const start = now();
  let watched = uuids && uuids.length > 0 ? new Set(uuids) : undefined;
  for (;;) {
    const all = await fetchRuns();
    // Without uuids, follow the runs that were queued or in progress at the first read, so a run that
    // finishes in between stays in the answer.
    if (!watched)
      watched = new Set(all.filter(stillRunning).map((run) => run.uuid));
    const runs = all.filter((run) => watched!.has(run.uuid));
    const waitedMs = now() - start;
    if (runs.length === 0) return { kind: "none", waitedMs };
    if (!runs.some(stillRunning)) return { kind: "finished", runs, waitedMs };
    const left = timeoutMs - waitedMs;
    if (left <= 0 || cancelled()) return { kind: "running", runs, waitedMs };
    onWaiting?.(waitedMs, runs);
    await sleep(Math.min(intervalMs, left));
  }
}
