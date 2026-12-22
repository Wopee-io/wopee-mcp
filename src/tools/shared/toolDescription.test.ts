// Run with: node --test src/tools/shared/toolDescription.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";

import { configFor } from "./toolDescription.ts";

const config = { title: "T", description: "local", remoteDescription: "remote" };

test("the hosted server registers the remote description", () => {
  assert.deepEqual(configFor(config, { remote: true }), { title: "T", description: "remote" });
});

test("the local server registers the local description", () => {
  assert.deepEqual(configFor(config, { remote: false }), { title: "T", description: "local" });
});

test("a tool without a remote description keeps its own on both servers", () => {
  assert.deepEqual(configFor({ description: "one" }, { remote: true }), { description: "one" });
});

test("the hosted server registers the remote input where a tool has one", () => {
  const tool = { description: "one", inputSchema: "local input", remoteInputSchema: "remote input" };

  assert.deepEqual(configFor(tool, { remote: true }), { description: "one", inputSchema: "remote input" });
  assert.deepEqual(configFor(tool, { remote: false }), { description: "one", inputSchema: "local input" });
});
