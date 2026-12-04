// What the agent gets back for a finished visual run. No runtime imports (loads under `node --test`).

export interface StoppedRun {
  uuid: string;
  name: string | null;
  suiteRunningStatus: string | null;
  url?: string | null;
  stepCounts?: Record<string, number> | null;
  scenarioCounts?: Record<string, number> | null;
}

/** An api that answers a stop without the run's link and counts names the missing field. */
export const isMissingCountsField = (message: string): boolean =>
  /Cannot query field "(url|stepCounts|scenarioCounts)"/.test(message);

/** `countsSupported` is false when the api could not answer with counts at all. */
export const formatFinishResult = (
  run: StoppedRun,
  { countsSupported }: { countsSupported: boolean },
) => ({
  runId: run.uuid,
  name: run.name,
  status: run.suiteRunningStatus,
  url: run.url ?? null,
  stepCounts: run.stepCounts ?? null,
  scenarioCounts: run.scenarioCounts ?? null,
  ...(!countsSupported
    ? {
        note: "The run is finished. This Wopee.io api does not report counts or the run link yet: open the run in Commander to see the results.",
      }
    : !run.stepCounts
      ? {
          note: "The run is finished. It is not a visual run, so it has no visual counts.",
        }
      : {
          note: "Counts are as of now. new and unresolved steps are neither passes nor fails: both wait for a person to approve or reject them in Commander (url). Call wopee_finish_visual_run again later to count the decisions made there.",
        }),
});
