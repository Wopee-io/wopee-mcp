// The built tool against a stand-in api: what a dispatch sends. Run with: npm test (`pretest` builds build/).
import { test } from "node:test";
import assert from "node:assert/strict";

/** The `input` the api receives for a call of the tool with these arguments. */
async function sentInput(args: Record<string, unknown>) {
  process.env.WOPEE_API_KEY = "key";
  process.env.WOPEE_PROJECT_UUID = "project";
  const { wopeeDispatchAnalysis } = await import("../../../build/tools/wopee_dispatch_analysis/index.js");
  const realFetch = globalThis.fetch;
  let input: any;
  globalThis.fetch = (async (_url: unknown, init: { body: string }) => {
    input = JSON.parse(init.body).variables.input;
    return Response.json({ data: { dispatchAnalysis: { uuid: "suite-1" } } });
  }) as typeof fetch;
  try {
    const result = await wopeeDispatchAnalysis.handler(args);
    assert.match(result.content[0].text, /suite-1/);
  } finally {
    globalThis.fetch = realFetch;
  }
  return input;
}

test("a dispatch sends the starting URL and the cookie choice", async () => {
  const { suiteAnalysisConfig } = await sentInput({
    startingUrl: "https://preview.example.com",
    cookiesPreference: "DECLINE_ALL",
  });
  assert.equal(suiteAnalysisConfig.startingUrl, "https://preview.example.com");
  assert.equal(suiteAnalysisConfig.cookiesPreference, "DECLINE_ALL");
});

test("a test login is sent with the analysis", async () => {
  const { suiteAnalysisConfig } = await sentInput({ username: "tester", password: "secret-1" });
  assert.equal(suiteAnalysisConfig.username, "tester");
  assert.equal(suiteAnalysisConfig.password, "secret-1");
});

test("inputs left out are null, so the project's or the suite's values apply", async () => {
  const { suiteAnalysisConfig } = await sentInput({});
  assert.deepEqual(new Set(Object.values(suiteAnalysisConfig)), new Set([null]));
});

test("a starting URL without http(s) is refused", async () => {
  const { WopeeDispatchAnalysisInputSchema } = await import("../../../build/tools/wopee_dispatch_analysis/schema.js");
  const accepts = (startingUrl: string) => WopeeDispatchAnalysisInputSchema.safeParse({ startingUrl }).success;
  assert.equal(accepts("https://preview.example.com/login"), true);
  assert.equal(accepts("preview.example.com"), false);
});
