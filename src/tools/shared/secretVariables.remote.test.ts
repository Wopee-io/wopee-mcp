// Run with: npm test (it imports build/, which `pretest` builds).
// Secret values over a remote and a local connection, as an MCP client sees it: the api is faked at fetch.
import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";

const { createServer } = await import("../../../build/server.js");
const { runWithRemoteContext } = await import("../../../build/utils/getConfig.js");

const COMMANDER = "https://cmd.example/tests?projectId=p-1";

const STORED_URL = "https://bob:hunter2@s.io";
const STORED = JSON.stringify([{ key: "BASE_URL", value: STORED_URL }]);

let sent: string[];
const realFetch = globalThis.fetch;

beforeEach(() => {
  sent = [];
  process.env.WOPEE_API_KEY = "key";
  process.env.WOPEE_PROJECT_UUID = "project";
  globalThis.fetch = (async (_url: string, init: { body: string }) => {
    sent.push(init.body);
    return Response.json({ data: { updateProjectVariables: true, updateSuiteVariables: true, dispatchAnalysis: { uuid: "suite-1" }, setupCheck: { commanderUrl: COMMANDER, appUrl: STORED_URL, plan: "PREMIUM" }, fetchProjectVariables: STORED, fetchSuiteVariables: STORED } });
  }) as typeof fetch;
});
afterEach(() => {
  globalThis.fetch = realFetch;
});

/** Runs `use` with a client connected to the hosted server, or to the local one. */
const connected = async ({ remote }: { remote: boolean }, use: (client: Client) => Promise<void>) => {
  const connect = async () => {
    const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
    const client = new Client({ name: "test", version: "1" });
    await Promise.all([createServer({ remote }).connect(serverSide), client.connect(clientSide)]);
    try {
      await use(client);
    } finally {
      await client.close();
    }
  };
  return remote
    ? runWithRemoteContext({ apiUrl: "https://api.example/graphql", authToken: "token", projectUuid: "p-1" }, connect)
    : connect();
};

const PASSWORD = { key: "TESTING_PASSWORD", value: "hunter2" };
const BASE_URL = { key: "BASE_URL", value: "https://staging.example.com" };

/** Both tools that take variables, each called with these. */
const calls = (variables: Array<{ key: string; value: string }>) => [
  { name: "wopee_update_variables", arguments: { level: "PROJECT", variables } },
  { name: "wopee_update_variables", arguments: { level: "ANALYSIS", suiteUuid: "suite-1", variables } },
  { name: "wopee_dispatch_analysis", arguments: { additionalVariables: variables } },
];
type Result = { isError?: boolean; content: Array<{ text: string }> };

test("a remote call with a secret is refused with a link to set it, and nothing is written", async () => {
  await connected({ remote: true }, async (client) => {
    for (const call of calls([BASE_URL, PASSWORD])) {
      const result = (await client.callTool(call)) as Result;
      assert.equal(result.isError, true, call.name);
      assert.match(result.content[0].text, /Refused.*TESTING_PASSWORD/);
      const link = "suiteUuid" in call.arguments ? "&tab=ANALYSIS&analysisId=suite-1&step=inputs" : "&settings=env_variables";
      assert.ok(result.content[0].text.includes(COMMANDER + link), result.content[0].text);
      assert.doesNotMatch(result.content[0].text, /hunter2/);
    }
  });
  assert.equal(sent.length, 3);
  for (const body of sent) {
    assert.match(body, /query SetupCheck/);
    assert.doesNotMatch(body, /hunter2/);
  }
});

test("a remote starting URL with a password is refused", async () => {
  await connected({ remote: true }, async (client) => {
    const startingUrl = "https://bob:hunter2@staging.example.com";
    const result = (await client.callTool({ name: "wopee_dispatch_analysis", arguments: { startingUrl } })) as Result;
    assert.equal(result.isError, true);
    assert.ok(result.content[0].text.includes(`${COMMANDER}&settings=general_settings`), result.content[0].text);
    assert.doesNotMatch(result.content[0].text, /hunter2/);
  });
  for (const body of sent) assert.doesNotMatch(body, /DispatchAnalysis|hunter2/);
});

test("a URL password stored in Commander is not read back over a remote connection", async () => {
  const reads = [
    { name: "wopee_setup_check", arguments: {} },
    { name: "wopee_fetch_variables", arguments: { level: "PROJECT" } },
    { name: "wopee_fetch_variables", arguments: { level: "ANALYSIS", suiteUuid: "suite-1" } },
  ];
  await connected({ remote: true }, async (client) => {
    for (const read of reads) {
      const { text } = ((await client.callTool(read)) as Result).content[0];
      assert.match(text, /https:\/\/bob:\*\*\*@s\.io/, read.name);
      assert.doesNotMatch(text, /hunter2/, read.name);
    }
  });
});

test("a rerun links to the analysis it reruns", async () => {
  await connected({ remote: true }, async (client) => {
    const rerun = { suiteUuid: "suite-2", analysisIdentifier: "A002", mode: "FULL" };
    const call = { name: "wopee_dispatch_analysis", arguments: { rerun, additionalVariables: [PASSWORD] } };
    const { content } = (await client.callTool(call)) as Result;
    assert.ok(content[0].text.includes(`${COMMANDER}&tab=ANALYSIS&analysisId=suite-2&step=inputs`), content[0].text);
  });
});

test("an analysis call without its suiteUuid asks for it, not for the project's variables", async () => {
  await connected({ remote: true }, async (client) => {
    const call = { name: "wopee_update_variables", arguments: { level: "ANALYSIS", variables: [PASSWORD] } };
    assert.match(((await client.callTool(call)) as Result).content[0].text, /^suiteUuid is required/);
  });
});

test("the refusal holds when the api cannot be reached for the link", async () => {
  globalThis.fetch = (async () => {
    throw new Error("unreachable");
  }) as typeof fetch;
  await connected({ remote: true }, async (client) => {
    const { isError, content } = (await client.callTool(calls([PASSWORD])[0])) as Result;
    assert.equal(isError, true);
    assert.match(content[0].text, /More › Settings › Environment Variables/);
  });
});

test("a remote call without a secret goes through", async () => {
  await connected({ remote: true }, async (client) => {
    for (const call of calls([BASE_URL])) assert.notEqual(((await client.callTool(call)) as Result).isError, true, call.name);
  });
  assert.equal(sent.length, 3);
});

test("the local server still takes a secret", async () => {
  await connected({ remote: false }, async (client) => {
    for (const call of calls([PASSWORD])) assert.notEqual(((await client.callTool(call)) as Result).isError, true, call.name);
  });
  assert.equal(sent.length, 3);
  for (const body of sent) assert.match(body, /hunter2/);
});

test("the remote tools point to Commander for secrets, and the local ones are unchanged", async () => {
  const described = async (remote: boolean) => {
    const text: Record<string, string> = {};
    await connected({ remote }, async (client) => {
      for (const tool of (await client.listTools()).tools) text[tool.name] = JSON.stringify(tool);
    });
    return text;
  };
  const remote = await described(true);
  const local = await described(false);

  assert.match(remote.wopee_setup_check, /link to its Environment Variables/);
  for (const name of ["wopee_update_variables", "wopee_dispatch_analysis"]) {
    assert.match(remote[name], /non-secret values only/i, name);
    assert.match(remote[name], /is refused/, name);
    assert.doesNotMatch(local[name], /is refused/, name);
  }
  assert.match(remote.wopee_generate_artifact, /ask the user to set missing ones in Commander/);
  assert.doesNotMatch(remote.wopee_generate_artifact, /wopee_update_variables/);
  assert.match(local.wopee_generate_artifact, /set missing ones with wopee_update_variables/);
});
