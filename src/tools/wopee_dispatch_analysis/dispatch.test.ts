// The built server against a stand-in api: what an analysis dispatch sends, and the wait for it.
// Run with: npm test (`pretest` builds build/).
import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const SERVER = fileURLToPath(new URL("../../../build/index.js", import.meta.url));
const UUID = "11111111-2222-3333-4444-555555555555";

const section = (status: string) => ({ uuid: "g", status, isGenerated: status === "FINISHED", reason: null });
const suite = (running: string, status: string) => ({
  uuid: UUID,
  name: "Analysis - A001",
  suiteType: "ANALYSIS",
  executionStatus: "FINISHED",
  analysisIdentifier: "A001",
  suiteRunningStatus: running,
  agentReportStatus: "PASSED",
  generatedAnalysisDataState: Object.fromEntries(
    ["appContext", "generalUserStories", "userStories", "testCases"].map((name) => [name, section(status)]),
  ),
});

type Call = { query: string; variables: { input?: Record<string, any> } };

/** Runs `use` with a client of the built stdio server, whose api answers from `suites` in order. */
async function withServer(suites: object[], use: (client: Client, calls: Call[]) => Promise<void>) {
  const calls: Call[] = [];
  let reads = 0;
  const api = createServer((req, res) => {
    let body = "";
    req.on("data", (chunk) => (body += chunk));
    req.on("end", () => {
      const call = JSON.parse(body) as Call;
      calls.push(call);
      const data = call.query.includes("mutation DispatchAnalysis")
        ? { dispatchAnalysis: suite("IN_PROGRESS", "NOT_STARTED") }
        : call.query.includes("query FetchAnalysisSuites")
          ? { fetchAnalysisSuites: [suites[Math.min(reads++, suites.length - 1)]] }
          : { fetchExecutedTestCases: [] };
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ data }));
    });
  });
  await new Promise<void>((resolve) => api.listen(0, "127.0.0.1", resolve));
  const cwd = mkdtempSync(join(tmpdir(), "wopee-mcp-dispatch-"));
  const client = new Client({ name: "test", version: "1" });
  try {
    await client.connect(
      new StdioClientTransport({
        command: process.execPath,
        args: [SERVER],
        cwd,
        stderr: "ignore",
        env: {
          PATH: process.env.PATH ?? "",
          XDG_CONFIG_HOME: cwd,
          WOPEE_API_KEY: "key",
          WOPEE_PROJECT_UUID: "project",
          WOPEE_API_URL: `http://127.0.0.1:${(api.address() as { port: number }).port}/`,
        },
      }),
    );
    await use(client, calls);
  } finally {
    await client.close();
    api.close();
    api.closeAllConnections();
    rmSync(cwd, { recursive: true, force: true });
  }
}

const textOf = (result: unknown) => (result as { content: { text: string }[] }).content[0].text;

test("a dispatch sends the URL, login and cookie choice as an interactive crawl", async () => {
  await withServer([], async (client, calls) => {
    const result = await client.callTool({
      name: "wopee_dispatch_analysis",
      arguments: {
        startingUrl: "https://preview.example.com",
        username: "tester",
        password: "secret-1",
        cookiesPreference: "DECLINE_ALL",
      },
    });
    assert.deepEqual(calls.at(-1)?.variables.input, {
      projectUuid: "project",
      suiteAnalysisConfig: {
        startingUrl: "https://preview.example.com",
        username: "tester",
        password: "secret-1",
        cookiesPreference: "DECLINE_ALL",
        additionalInstructions: null,
        additionalVariables: null,
      },
      rerun: null,
      interactive: true,
    });
    assert.match(textOf(result), new RegExp(`wopee_wait_for_analysis with suiteUuid "${UUID}"`));
    assert.doesNotMatch(textOf(result), /secret-1/);
  });
});

test("a starting URL without http(s) starts nothing", async () => {
  await withServer([], async (client, calls) => {
    const result = await client
      .callTool({ name: "wopee_dispatch_analysis", arguments: { startingUrl: "preview.example.com" } })
      .catch((error: Error) => ({ isError: true, content: [{ text: error.message }] }));
    assert.equal(result.isError, true);
    assert.match(textOf(result), /https?:\/\//);
    assert.equal(calls.length, 0);
  });
});

test("one wait returns the result of a running analysis and sends progress meanwhile", async () => {
  await withServer([suite("IN_PROGRESS", "NOT_STARTED"), suite("FINISHED", "FINISHED")], async (client) => {
    const progress: unknown[] = [];
    const result = await client.callTool(
      { name: "wopee_wait_for_analysis", arguments: { suiteUuid: UUID, timeoutSeconds: 900 } },
      undefined,
      { onprogress: (p) => progress.push(p) },
    );
    assert.match(textOf(result), /Analysis A001 finished/);
    assert.match(textOf(result), /Test cases are ready/);
    assert.deepEqual(progress, [{ progress: 0, total: 900, message: "The agent is exploring the app" }]);
  });
});
