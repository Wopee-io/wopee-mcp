// Run with: npm test (it imports build/, which `pretest` builds).
// A visual run over a remote connection, as an MCP client sees it: the api is faked at fetch.
import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";

const { createServer } = await import("../../../build/server.js");
const { runWithRemoteContext } = await import("../../../build/utils/getConfig.js");

const WRITES = ["wopee_start_visual_run", "wopee_check_visual", "wopee_finish_visual_run"];
const WINDOW = {
  url: "https://api.example/visual-uploads/run-1",
  credential: "p-1.1767200400.signature",
  expiresAt: "2027-01-05T13:00:00.000Z",
};
const CHECKPOINT = { id: "checkpoint-1", status: "new", stepName: "Payment", trackName: "Checkout-Payment", diffPercent: null, url: "https://cmd.example/step" };

type Call = { query: string; variables: Record<string, any> };
let calls: Call[];
let uploadWindow: typeof WINDOW | null;
let stepAnswer: Record<string, unknown>;
const realFetch = globalThis.fetch;

beforeEach(() => {
  calls = [];
  uploadWindow = WINDOW;
  stepAnswer = { data: { createIntegrationStep: CHECKPOINT } };
  globalThis.fetch = (async (_url: string, init: { body: string }) => {
    const call = JSON.parse(init.body) as Call;
    calls.push(call);
    const run = { uuid: "run-1", name: "Checkout", suiteRunningStatus: "IN_PROGRESS", suiteIntegrationConfig: { branchName: "master" } };
    const answer = call.query.includes("createIntegrationSuite(")
      ? { data: { createIntegrationSuite: { ...run, uploadWindow } } }
      : call.query.includes("createIntegrationScenario(")
        ? { data: { createIntegrationScenario: { uuid: "scenario-1" } } }
        : stepAnswer;
    return new Response(JSON.stringify(answer), { status: 200 });
  }) as typeof fetch;
});
afterEach(() => {
  globalThis.fetch = realFetch;
});

/** Runs `use` with a client connected to the hosted server. */
const connected = (use: (client: Client) => Promise<void>, { readOnly = false } = {}) =>
  runWithRemoteContext({ apiUrl: "https://api.example/graphql", authToken: "token", projectUuid: "p-1" }, async () => {
    const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
    const client = new Client({ name: "test", version: "1" });
    const server = createServer({ remote: true, readOnly });
    await Promise.all([server.connect(serverSide), client.connect(clientSide)]);
    try {
      await use(client);
    } finally {
      await client.close();
    }
  });

const call = async (client: Client, name: string, args: Record<string, unknown>) => {
  const result = (await client.callTool({ name, arguments: args })) as { isError?: boolean; content: Array<{ text: string }> };
  return { isError: result.isError === true, text: result.content[0].text };
};
const CHECK = { runId: "run-1", scenario: "Checkout", step: "Payment", index: 3 };

test("a read and write connection gets the visual tools, and a check takes an index, not a path", async () => {
  await connected(async (client) => {
    const { tools } = await client.listTools();
    for (const name of WRITES) assert.ok(tools.some((tool) => tool.name === name), name);

    const check = tools.find((tool) => tool.name === "wopee_check_visual")!;
    const inputs = Object.keys(check.inputSchema.properties ?? {});
    assert.ok(check.inputSchema.required?.includes("index"));
    for (const name of ["imagePath", "htmlPath"]) assert.equal(inputs.includes(name), false, name);
    assert.match(check.description ?? "", /cannot read your files/);
  });
});

test("a read-only connection gets none of the visual tools that write", async () => {
  await connected(
    async (client) => {
      const names = (await client.listTools()).tools.map((tool) => tool.name);
      for (const name of WRITES) assert.equal(names.includes(name), false, name);
    },
    { readOnly: true },
  );
});

test("a start returns the run, the upload command and the exact time uploads end", async () => {
  await connected(async (client) => {
    const { isError, text } = await call(client, "wopee_start_visual_run", { name: "Checkout" });

    assert.equal(isError, false);
    const { runId, upload } = JSON.parse(text);
    assert.equal(runId, "run-1");
    assert.equal(upload.expiresAt, WINDOW.expiresAt);
    assert.equal(
      upload.command,
      `curl -sS --upload-file <file.png> -H 'Authorization: Bearer ${WINDOW.credential}' '${WINDOW.url}/<index>.png'`,
    );
  });
});

test("a start says so when the instance takes no uploads, and names the run it opened", async () => {
  uploadWindow = null;
  await connected(async (client) => {
    const { isError, text } = await call(client, "wopee_start_visual_run", { name: "Checkout" });

    assert.equal(isError, true);
    assert.match(text, /Run run-1 is open, but this Wopee.io instance does not accept uploads/);
  });
});

test("a check compares the uploaded index and leaves telling a retry apart to the api", async () => {
  await connected(async (client) => {
    const { isError, text } = await call(client, "wopee_check_visual", { ...CHECK, tolerance: 0.5 });

    assert.equal(isError, false);
    assert.equal(JSON.parse(text).status, "new");
    assert.deepEqual(calls.at(-1)!.variables.input, {
      projectUuid: "p-1",
      scenarioUuid: "scenario-1",
      stepName: "Payment",
      trackName: "Checkout-Payment",
      pixelToPixelDiffTolerance: 0.5,
      imageUploadIndex: 3,
    });

    await call(client, "wopee_check_visual", { ...CHECK, withHtml: true });
    assert.equal(calls.at(-1)!.variables.input.pageContentUploadIndex, 3);
  });
});

test("a check of an index with nothing uploaded passes on the api's reason", async () => {
  const message = "Nothing is uploaded to this run as 3.png. Upload it first, then check it again.";
  stepAnswer = { errors: [{ message, extensions: { code: "BAD_USER_INPUT" } }], data: { createIntegrationStep: null } };
  await connected(async (client) => {
    const { isError, text } = await call(client, "wopee_check_visual", CHECK);

    assert.equal(isError, true);
    assert.ok(text.includes(message), text);
  });
});

test("a local path is refused before the api is called", async () => {
  await connected(async (client) => {
    const { runId, scenario, step } = CHECK;
    const { isError } = await call(client, "wopee_check_visual", { runId, scenario, step, imagePath: "/etc/hosts" });

    assert.equal(isError, true);
    assert.equal(calls.length, 0);
  });
});
