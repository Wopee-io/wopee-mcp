// Run with: npm test (it imports build/, which `pretest` builds). The handler has runtime imports
// that `node --test` cannot resolve from the .ts sources.
import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";

const { wopeeStartVisualRun } = await import("../../../build/tools/wopee_start_visual_run/index.js");
const { uniqueRunName } = await import("../../../build/tools/wopee_start_visual_run/factory.js");

type Call = { query: string; variables: Record<string, any> };
let calls: Call[];
const realFetch = globalThis.fetch;

const MISSING_RUN_QUERY = {
  errors: [
    {
      message: 'Cannot query field "fetchIntegrationSuite" on type "Query".',
      extensions: { code: "GRAPHQL_VALIDATION_FAILED" },
    },
  ],
};

/**
 * The api as it behaves: a suiteUuid it knows returns that run, anything else opens a new one.
 * `readsRuns: false` is an api released before a run could be read by its id.
 */
function fakeApi({ known = [] as string[], readsRuns = true } = {}) {
  let created = 0;
  globalThis.fetch = (async (_url: string, init: { body: string }) => {
    const call = JSON.parse(init.body) as Call;
    calls.push(call);
    const { name, suiteUuid, suiteIntegrationConfig } = call.variables;
    if (call.query.includes("fetchIntegrationSuite(")) {
      if (!readsRuns) return new Response(JSON.stringify(MISSING_RUN_QUERY), { status: 400 });
      const run = known.includes(suiteUuid) ? { uuid: suiteUuid, name: "Nightly 2026-12-01 02:00 ab12" } : null;
      return new Response(JSON.stringify({ data: { fetchIntegrationSuite: run } }), { status: 200 });
    }
    const joined = suiteUuid && known.includes(suiteUuid);
    const run = {
      uuid: joined ? suiteUuid : `new-run-${++created}`,
      name: joined ? "Nightly 2026-12-01 02:00 ab12" : name,
      suiteRunningStatus: "IN_PROGRESS",
      suiteIntegrationConfig: { branchName: joined ? "main" : suiteIntegrationConfig.branchName },
    };
    return new Response(JSON.stringify({ data: { createIntegrationSuite: run } }), { status: 200 });
  }) as typeof fetch;
}

const start = async (input: Record<string, unknown>) => {
  const result = await wopeeStartVisualRun.handler(input as never);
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

test("two starts with the same name open two runs, under unique names on master", async () => {
  fakeApi();

  const first = await start({ name: "Checkout" });
  const second = await start({ name: "Checkout" });

  assert.notEqual(first.answer.runId, second.answer.runId);
  assert.notEqual(calls[0].variables.name, calls[1].variables.name);
  for (const call of calls) {
    assert.match(call.variables.name, /^Checkout \d{4}-\d{2}-\d{2} \d{2}:\d{2} [a-z0-9]{4}$/);
    assert.deepEqual(call.variables.suiteIntegrationConfig, { branchName: "master" });
    assert.equal(call.variables.projectUuid, "p-1");
    assert.equal("suiteUuid" in call.variables, false);
  }
  assert.equal(first.answer.joined, false);
  assert.equal(first.answer.branch, "master");
});

// The local server reads the files itself, and an older api does not know the field.
test("a local start neither asks for an upload window nor offers one", async () => {
  fakeApi();

  const { answer } = await start({ name: "Checkout" });

  assert.equal(calls[0].query.includes("uploadWindow"), false);
  assert.equal("upload" in answer, false);
});

test("a start on a branch opens the run on that branch", async () => {
  fakeApi();

  const { answer } = await start({ name: "Checkout", branch: "feature/pay" });

  assert.deepEqual(calls[0].variables.suiteIntegrationConfig, { branchName: "feature/pay" });
  assert.equal(answer.branch, "feature/pay");
});

test("a start with a runId joins that run and returns the same id", async () => {
  fakeApi({ known: ["ci-run"] });

  const { answer } = await start({ name: "Checkout", runId: "ci-run" });

  // The run is looked up in this project first, then joined.
  assert.deepEqual(calls[0].variables, { projectUuid: "p-1", suiteUuid: "ci-run" });
  assert.equal(calls[1].variables.suiteUuid, "ci-run");
  assert.equal(answer.runId, "ci-run");
  assert.equal(answer.joined, true);
  assert.equal(answer.branch, "main");
  assert.equal(answer.note, undefined);
});

test("a runId the project does not have is refused, and no run is opened", async () => {
  fakeApi();

  const result = await wopeeStartVisualRun.handler({ name: "Checkout", runId: "gone" } as never);

  assert.equal(result.isError, true);
  assert.match(result.content[0].text, /This project has no run gone\./);
  assert.match(result.content[0].text, /No run was opened/);
  assert.equal(calls.length, 1);
  assert.match(calls[0].query, /fetchIntegrationSuite/);
});

test("a start without a runId looks nothing up", async () => {
  fakeApi();

  await start({ name: "Checkout" });

  assert.equal(calls.length, 1);
  assert.match(calls[0].query, /createIntegrationSuite/);
});

test("on an api that cannot read a run, a known runId is still joined", async () => {
  fakeApi({ known: ["ci-run"], readsRuns: false });

  const { answer } = await start({ name: "Checkout", runId: "ci-run" });

  assert.equal(answer.runId, "ci-run");
  assert.equal(answer.joined, true);
});

test("on an api that cannot read a run, an unknown runId says a new run was opened instead", async () => {
  fakeApi({ readsRuns: false });

  const { answer } = await start({ name: "Checkout", runId: "gone" });

  assert.equal(answer.joined, false);
  assert.match(answer.note, /no run gone, so a new run was opened instead/);
});

test("the unique name reads as the local date and time", () => {
  const name = uniqueRunName("Home", new Date(2026, 11, 4, 9, 5));

  assert.match(name, /^Home 2026-12-04 09:05 [a-z0-9]{4}$/);
});
