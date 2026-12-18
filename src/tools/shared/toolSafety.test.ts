// Run with: node --test src/tools/shared/toolSafety.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";

import { TOOL_SAFETY, callsWriteTool } from "./toolSafety.ts";

const safety = Object.entries(TOOL_SAFETY);

test("every tool folder has an entry", () => {
  const folders = readdirSync(new URL("..", import.meta.url), { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && entry.name.startsWith("wopee_"))
    .map((entry) => entry.name)
    .sort();
  assert.deepEqual(Object.keys(TOOL_SAFETY).sort(), folders);
});

test("a tool that writes is never hinted read-only, and a reader never destructive", () => {
  for (const [name, { writes, annotations }] of safety) {
    assert.equal(annotations.readOnlyHint, !writes, name);
    if (!writes) assert.equal(annotations.destructiveHint, false, name);
  }
});

test("tools that overwrite stored work are hinted destructive", () => {
  for (const name of ["wopee_update_artifact", "wopee_update_variables", "wopee_generate_artifact"] as const) {
    assert.equal(TOOL_SAFETY[name].annotations.destructiveHint, true, name);
  }
});

test("tools that return stored content are marked", () => {
  for (const name of ["wopee_fetch_artifact", "wopee_fetch_executed_test_cases", "wopee_read_chat_history"] as const) {
    assert.equal(TOOL_SAFETY[name].returnsProjectData, true, name);
  }
});

// Each start opens a run; a repeated check replays, and finishing twice changes nothing.
test("the visual tools write inside Wopee.io, and only start is not idempotent", () => {
  assert.deepEqual(
    (["wopee_start_visual_run", "wopee_check_visual", "wopee_finish_visual_run"] as const).map((name) => [
      name,
      TOOL_SAFETY[name].writes,
      TOOL_SAFETY[name].annotations.idempotentHint,
      TOOL_SAFETY[name].annotations.openWorldHint,
      TOOL_SAFETY[name].annotations.destructiveHint,
    ]),
    [
      ["wopee_start_visual_run", true, false, false, false],
      ["wopee_check_visual", true, true, false, false],
      ["wopee_finish_visual_run", true, true, false, false],
    ],
  );
});

test("reading a visual run changes nothing, so a read-only connection may call it", () => {
  assert.equal(TOOL_SAFETY.wopee_fetch_visual_run.writes, false);
  assert.equal(TOOL_SAFETY.wopee_fetch_visual_run.annotations.readOnlyHint, true);
});

test("only a call of a writing tool counts as one", () => {
  const call = (name: unknown) => ({ method: "tools/call", params: { name } });
  assert.equal(callsWriteTool(call("wopee_dispatch_agent")), true);
  assert.equal(callsWriteTool(call("wopee_fetch_artifact")), false);
  assert.equal(callsWriteTool(call("no_such_tool")), false);
  assert.equal(callsWriteTool(call("constructor")), false);
  assert.equal(callsWriteTool(call(5)), false);
  assert.equal(callsWriteTool({ method: "tools/list" }), false);
  assert.equal(callsWriteTool(null), false);
});
