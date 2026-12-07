// Run with: node --test src/tools/shared/generationReasonFallback.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";

import {
  isUnknownGenerationReason,
  requestWithGenerationReason,
  withoutFields,
  withoutGenerationReason,
} from "./generationReasonFallback.ts";
import { FetchAnalysisSuites } from "./gql-queries.ts";

// What an API without the field answers, as requestClient surfaces it.
const UNKNOWN_REASON = new Error(
  'HTTP 400: Cannot query field "reason" on type "GenerationState".',
);

test("the suites query asks for every section's reason", () => {
  assert.equal(FetchAnalysisSuites.match(/^\s*reason\s*$/gm)?.length, 5);
});

test("strips only the reason selections", () => {
  const stripped = withoutGenerationReason(FetchAnalysisSuites);
  assert.doesNotMatch(stripped, /^\s*reason\s*$/m);
  assert.equal(
    stripped.split("\n").length,
    FetchAnalysisSuites.split("\n").length - 5,
  );
  assert.match(stripped, /isGenerated/);
  assert.match(stripped, /status/);
});

test("recognises only the API's unknown-reason rejection", () => {
  assert.equal(isUnknownGenerationReason(UNKNOWN_REASON), true);
  assert.equal(
    isUnknownGenerationReason(
      new Error('Cannot query field "foo" on type "GenerationState".'),
    ),
    false,
  );
  assert.equal(isUnknownGenerationReason(new Error("Not Authorised!")), false);
  assert.equal(isUnknownGenerationReason(undefined), false);
});

test("asks once when the API knows the field", async () => {
  const queries: string[] = [];
  const result = await requestWithGenerationReason(
    async (query) => {
      queries.push(query);
      return { ok: true };
    },
    FetchAnalysisSuites,
    { projectUuid: "p-1" },
  );

  assert.deepEqual(result, { ok: true });
  assert.deepEqual(queries, [FetchAnalysisSuites]);
});

test("retries without reason against an API that predates it", async () => {
  const calls: { query: string; variables: Record<string, unknown> }[] = [];
  const result = await requestWithGenerationReason(
    async (query, variables) => {
      calls.push({ query, variables });
      if (calls.length === 1) throw UNKNOWN_REASON;
      return { fetchAnalysisSuites: [] };
    },
    FetchAnalysisSuites,
    { projectUuid: "p-1" },
  );

  assert.deepEqual(result, { fetchAnalysisSuites: [] });
  assert.equal(calls.length, 2);
  assert.equal(calls[1].query, withoutGenerationReason(FetchAnalysisSuites));
  assert.deepEqual(calls[1].variables, { projectUuid: "p-1" });
});

test("the suites query asks for the crawl verdict", () => {
  assert.match(FetchAnalysisSuites, /^\s*agentReportStatus\s*$/m);
});

test("retries without both newer fields against an API that has neither", async () => {
  const calls: string[] = [];
  await requestWithGenerationReason(
    async (query) => {
      calls.push(query);
      if (calls.length === 1)
        throw new Error(
          'HTTP 400: Cannot query field "agentReportStatus" on type "FetchAnalysisSuiteResponse".; Cannot query field "reason" on type "GenerationState".',
        );
      return { fetchAnalysisSuites: [] };
    },
    FetchAnalysisSuites,
    { projectUuid: "p-1" },
  );

  assert.equal(calls.length, 2);
  assert.doesNotMatch(calls[1], /^\s*(reason|agentReportStatus)\s*$/m);
  assert.match(calls[1], /suiteRunningStatus/);
});

test("drops only the verdict when the API knows the reason", async () => {
  const calls: string[] = [];
  await requestWithGenerationReason(
    async (query) => {
      calls.push(query);
      if (calls.length === 1)
        throw new Error('Cannot query field "agentReportStatus" on type "FetchAnalysisSuiteResponse".');
      return {};
    },
    FetchAnalysisSuites,
    {},
  );

  assert.equal(calls[1], withoutFields(FetchAnalysisSuites, ["agentReportStatus"]));
  assert.equal(calls[1].match(/^\s*reason\s*$/gm)?.length, 5);
});

test("passes any other failure through untouched, without a retry", async () => {
  let calls = 0;
  const failure = new Error("HTTP 401: Not Authorised!");
  await assert.rejects(
    requestWithGenerationReason(
      async () => {
        calls += 1;
        throw failure;
      },
      FetchAnalysisSuites,
      {},
    ),
    failure,
  );
  assert.equal(calls, 1);
});
