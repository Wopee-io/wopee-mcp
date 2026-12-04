// Run with: npm test (it imports build/, which `pretest` builds). The handler has runtime imports
// that `node --test` cannot resolve from the .ts sources.
import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const { wopeeCheckVisual } = await import("../../../build/tools/wopee_check_visual/index.js");
const { createCheckVisualStepInput } = await import("../../../build/tools/wopee_check_visual/factory.js");
const { setWorkspaceRoots } = await import("../../../build/utils/getConfig.js");

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 7, 7, 7]);
const CHECKPOINT = {
  id: "checkpoint-1",
  trackName: "Checkout-Payment",
  stepName: "Payment",
  status: "unresolved",
  diffPercent: 1.25,
  pixelToPixelDiffTolerance: 0,
  branchName: "master",
  baselineBranchName: null,
  url: "https://cmd.example/tests?projectId=p-1&suiteId=run-1&stepId=step-1&tab=RUNS",
};

type Call = { query: string; variables: Record<string, any> };
let calls: Call[];
let workspace: string;
const realFetch = globalThis.fetch;

/** Answers each GraphQL call with the next of `answers`: data, a Response, or an Error to throw. */
function fakeApi(...answers: Array<Record<string, unknown> | Response | Error>) {
  globalThis.fetch = (async (_url: string, init: { body: string }) => {
    calls.push(JSON.parse(init.body));
    const answer = answers.shift();
    if (answer instanceof Error) throw answer;
    if (answer instanceof Response) return answer;
    return new Response(JSON.stringify({ data: answer }), { status: 200 });
  }) as typeof fetch;
}

const check = (input: Record<string, unknown>) =>
  wopeeCheckVisual.handler({ runId: "run-1", scenario: "Checkout", step: "Payment", imagePath: "shot.png", ...input } as never);
const text = (result: { content: Array<{ text: string }> }) => result.content[0].text;

beforeEach(() => {
  calls = [];
  workspace = mkdtempSync(join(tmpdir(), "wopee-mcp-check-"));
  writeFileSync(join(workspace, "shot.png"), PNG);
  writeFileSync(join(workspace, "page.html"), "<html></html>");
  writeFileSync(join(workspace, "shot.jpg"), "not a png");
  setWorkspaceRoots([workspace]);
  process.env.WOPEE_API_KEY = "key";
  process.env.WOPEE_PROJECT_UUID = "p-1";
  process.env.WOPEE_API_URL = "https://api.example/graphql";
});

afterEach(() => {
  globalThis.fetch = realFetch;
  rmSync(workspace, { recursive: true, force: true });
});

test("checks a workspace PNG in the run's scenario and answers with the verdict and its meaning", async () => {
  fakeApi({ createIntegrationScenario: { uuid: "scenario-1" } }, { createIntegrationStep: CHECKPOINT });

  const result = await check({ htmlPath: "page.html", tolerance: 0.5, ignoreAreas: [{ x: 0, y: 0, width: 10, height: 20 }] });

  assert.equal(result.isError, undefined);
  assert.deepEqual(calls[0].variables, { projectUuid: "p-1", suiteUuid: "run-1", name: "Checkout" });
  const step = calls[1].variables.input;
  assert.equal(step.projectUuid, "p-1");
  assert.equal(step.scenarioUuid, "scenario-1");
  assert.equal(step.stepName, "Payment");
  assert.equal(step.trackName, "Checkout-Payment");
  assert.equal(step.imageBase64, PNG.toString("base64"));
  assert.equal(step.pageContentBase64, Buffer.from("<html></html>").toString("base64"));
  assert.equal(step.pixelToPixelDiffTolerance, 0.5);
  assert.deepEqual(step.ignoreAreas, [{ x: 0, y: 0, width: 10, height: 20 }]);
  assert.match(step.idempotencyKey, /^wopee-mcp:[0-9a-f]{64}$/);

  const answer = JSON.parse(text(result));
  assert.equal(answer.status, "unresolved");
  assert.equal(answer.diffPercent, 1.25);
  assert.equal(answer.checkpointId, "checkpoint-1");
  assert.equal(answer.url, CHECKPOINT.url);
  assert.match(answer.meaning, /not a pass and not a fail/);
});

// The api makes a new screenshot the baseline only when a person approves it.
test("a new screenshot is reported as waiting for approval, not as the baseline", async () => {
  fakeApi(
    { createIntegrationScenario: { uuid: "scenario-1" } },
    { createIntegrationStep: { ...CHECKPOINT, status: "new", diffPercent: null } },
  );

  const answer = JSON.parse(text(await check({})));

  assert.equal(answer.status, "new");
  assert.match(answer.meaning, /not a pass and not a fail/);
  assert.match(answer.meaning, /becomes the baseline only when a person approves it/);
  assert.doesNotMatch(answer.meaning, /became the baseline/);
});

test("refuses a file outside the workspace or not a PNG, before calling the api", async () => {
  fakeApi();

  const outside = await check({ imagePath: join(tmpdir(), "elsewhere.png") });
  const notPng = await check({ imagePath: "shot.jpg" });

  assert.equal(outside.isError, true);
  assert.match(text(outside), /File not found|only files inside the workspace/);
  assert.equal(notPng.isError, true);
  assert.match(text(notPng), /shot.jpg is not a PNG file/);
  assert.equal(calls.length, 0);
});

test("retries the comparison once after a dropped connection, with the same idempotency key", async () => {
  fakeApi(
    { createIntegrationScenario: { uuid: "scenario-1" } },
    new TypeError("fetch failed"),
    { createIntegrationStep: CHECKPOINT },
  );

  const result = await check({});

  assert.equal(result.isError, undefined);
  assert.equal(calls.length, 3);
  assert.equal(calls[1].variables.input.idempotencyKey, calls[2].variables.input.idempotencyKey);
});

test("does not retry the comparison after a server error", async () => {
  fakeApi(
    { createIntegrationScenario: { uuid: "scenario-1" } },
    new Response("boom", { status: 500 }),
    { createIntegrationStep: CHECKPOINT },
  );

  const result = await check({});

  assert.equal(result.isError, true);
  assert.equal(calls.length, 2);
});

test("the idempotency key covers every input, so a changed setting is compared again", () => {
  const ids = { projectUuid: "p-1", scenarioUuid: "scenario-1", imageBase64: "aW1n" };
  const input = { runId: "run-1", scenario: "Checkout", step: "Payment", imagePath: "shot.png" };
  const key = (extra: Record<string, unknown>, more: Record<string, unknown> = {}) =>
    createCheckVisualStepInput({ ...input, ...extra }, { ...ids, ...more }).idempotencyKey;

  assert.equal(key({}), key({}));
  for (const changed of [
    key({ tolerance: 1 }),
    key({ ignoreAreas: [{ x: 1, y: 1, width: 1, height: 1 }] }),
    key({ baselineBranch: "main" }),
    key({ viewport: "1280x720" }),
    key({}, { imageBase64: "b3RoZXI=" }),
    key({}, { scenarioUuid: "scenario-2" }),
  ]) {
    assert.notEqual(changed, key({}));
  }
});

test("the track name defaults to scenario-step, as the SDKs build it", () => {
  const ids = { projectUuid: "p-1", scenarioUuid: "s", imageBase64: "aW1n" };
  const input = { runId: "run-1", scenario: "Checkout", step: "Payment", imagePath: "shot.png" };

  assert.equal(createCheckVisualStepInput(input, ids).trackName, "Checkout-Payment");
  assert.equal(createCheckVisualStepInput({ ...input, trackName: "custom" }, ids).trackName, "custom");
});
