// Run with: npm test (it imports build/, which `pretest` builds). The handler has runtime imports
// that `node --test` cannot resolve from the .ts sources.
import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";

const { wopeeFinishVisualRun } = await import("../../../build/tools/wopee_finish_visual_run/index.js");

type Call = { query: string; variables: Record<string, any> };
let calls: Call[];
const realFetch = globalThis.fetch;

const STOPPED = { uuid: "run-1", name: "Checkout 2026-12-04 13:05 k3f9", suiteRunningStatus: "FINISHED" };
const COUNTS = {
  url: "https://cmd.example/tests?projectId=p-1&suiteId=run-1&tab=RUNS",
  stepCounts: { ok: 3, new: 1, failed: 0, approved: 0, unresolved: 2, pending: 0 },
  scenarioCounts: { passed: 1, failed: 0, unresolved: 1, new: 1 },
};

/** Answers each call with the next response: the run, or a GraphQL error with the given status. */
function fakeApi(...answers: Array<{ data: unknown } | { errors: unknown[]; status: number }>) {
  globalThis.fetch = (async (_url: string, init: { body: string }) => {
    calls.push(JSON.parse(init.body));
    const answer = answers.shift()!;
    const status = "status" in answer ? answer.status : 200;
    return new Response(JSON.stringify(answer), { status });
  }) as typeof fetch;
}

const finish = async () => {
  const result = await wopeeFinishVisualRun.handler({ runId: "run-1" });
  return { result, answer: JSON.parse(result.content[0].text) };
};

beforeEach(() => {
  calls = [];
  process.env.WOPEE_API_KEY = "key";
  process.env.WOPEE_PROJECT_UUID = "p-1";
  process.env.WOPEE_API_URL = "https://api.example/graphql";
});

afterEach(() => {
  globalThis.fetch = realFetch;
});

test("finishes the run and answers with its link and counts", async () => {
  fakeApi({ data: { stopIntegrationSuite: { ...STOPPED, ...COUNTS } } });

  const { answer } = await finish();

  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0].variables, { suiteUuid: "run-1" });
  assert.match(calls[0].query, /stepCounts/);
  assert.equal(answer.runId, "run-1");
  assert.equal(answer.status, "FINISHED");
  assert.equal(answer.url, COUNTS.url);
  assert.deepEqual(answer.stepCounts, COUNTS.stepCounts);
  assert.deepEqual(answer.scenarioCounts, COUNTS.scenarioCounts);
  assert.match(answer.note, /neither passes nor fails/);
  // A later call counts what was approved in Commander meanwhile.
  assert.match(answer.note, /Call wopee_finish_visual_run again later/);
});

test("on an api without the counts, finishes the run anyway and says why there are none", async () => {
  fakeApi(
    {
      status: 400,
      errors: [
        {
          message: 'Cannot query field "url" on type "StopSuiteResponse".',
          extensions: { code: "GRAPHQL_VALIDATION_FAILED" },
        },
      ],
    },
    { data: { stopIntegrationSuite: STOPPED } },
  );

  const { result, answer } = await finish();

  assert.equal(result.isError, undefined);
  assert.equal(calls.length, 2);
  assert.doesNotMatch(calls[1].query, /stepCounts|url/);
  assert.equal(answer.status, "FINISHED");
  assert.equal(answer.stepCounts, null);
  assert.match(answer.note, /does not report counts or the run link yet/);
});

test("a run that is not a visual run finishes with no counts", async () => {
  fakeApi({ data: { stopIntegrationSuite: { ...STOPPED, url: null, stepCounts: null, scenarioCounts: null } } });

  const { answer } = await finish();

  assert.match(answer.note, /not a visual run/);
});

test("any other error is reported, not retried as an old api", async () => {
  fakeApi({ status: 403, errors: [{ message: "Not Authorised!" }] });

  const result = await wopeeFinishVisualRun.handler({ runId: "run-1" });

  assert.equal(result.isError, true);
  assert.equal(calls.length, 1);
  assert.match(result.content[0].text, /AUTH_ERROR/);
});
