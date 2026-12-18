// Run with: npm test (it imports build/, which `pretest` builds). The handler has runtime imports
// that `node --test` cannot resolve from the .ts sources.
import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";

const { wopeeFetchVisualRun } = await import("../../../build/tools/wopee_fetch_visual_run/index.js");

type Call = { query: string; variables: Record<string, any> };
let calls: Call[];
const realFetch = globalThis.fetch;

const RUN = {
  uuid: "run-1",
  name: "Checkout 2026-12-04 13:05 k3f9",
  branchName: "feature/pay",
  suiteRunningStatus: "IN_PROGRESS",
  passRate: 50,
  createdAt: "2026-12-04T13:05:00.000Z",
  updatedAt: "2026-12-04T13:09:00.000Z",
};

function fakeApi(answer: { data: unknown } | { errors: unknown[]; status: number }) {
  globalThis.fetch = (async (_url: string, init: { body: string }) => {
    calls.push(JSON.parse(init.body));
    return new Response(JSON.stringify(answer), { status: "status" in answer ? answer.status : 200 });
  }) as typeof fetch;
}

const read = () => wopeeFetchVisualRun.handler({ runId: "run-1" });

beforeEach(() => {
  calls = [];
  process.env.WOPEE_API_KEY = "key";
  process.env.WOPEE_PROJECT_UUID = "p-1";
  process.env.WOPEE_API_URL = "https://api.example/graphql";
});

afterEach(() => {
  globalThis.fetch = realFetch;
});

test("reads the run of this project with a query, so nothing is closed", async () => {
  fakeApi({ data: { fetchIntegrationSuite: RUN } });

  const result = await read();

  assert.equal(result.isError, undefined);
  assert.equal(calls.length, 1);
  assert.match(calls[0].query, /^\s*query /);
  assert.deepEqual(calls[0].variables, { projectUuid: "p-1", suiteUuid: "run-1" });
  assert.deepEqual(JSON.parse(result.content[0].text), {
    runId: "run-1",
    name: RUN.name,
    branch: "feature/pay",
    status: "IN_PROGRESS",
    passRate: 50,
    createdAt: RUN.createdAt,
    updatedAt: RUN.updatedAt,
  });
});

test("a run the project does not have is an error that names the runId", async () => {
  fakeApi({ data: { fetchIntegrationSuite: null } });

  const result = await read();

  assert.equal(result.isError, true);
  assert.match(result.content[0].text, /This project has no run run-1\./);
});

test("an api that cannot read a run says so and points at finish", async () => {
  fakeApi({
    status: 400,
    errors: [
      {
        message: 'Cannot query field "fetchIntegrationSuite" on type "Query".',
        extensions: { code: "GRAPHQL_VALIDATION_FAILED" },
      },
    ],
  });

  const result = await read();

  assert.equal(result.isError, true);
  assert.match(result.content[0].text, /cannot read a run without closing it yet/);
  assert.match(result.content[0].text, /wopee_finish_visual_run/);
});

test("any other error is reported as it is", async () => {
  fakeApi({ status: 403, errors: [{ message: "Not Authorised!" }] });

  const result = await read();

  assert.equal(result.isError, true);
  assert.match(result.content[0].text, /AUTH_ERROR/);
});
