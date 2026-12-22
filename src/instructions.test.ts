import { test } from "node:test";
import assert from "node:assert/strict";

import { serverInstructions } from "./instructions.ts";

test("instructions tell a chat how to get a run's verdict", () => {
  const text = serverInstructions();
  assert.match(text, /wopee_dispatch_agent only starts them/);
  assert.match(text, /wopee_wait_for_execution/);
  assert.match(text, /wopee_wait_for_analysis/);
  assert.doesNotMatch(text, /read-only/);
});

test("a read-only connection is told it cannot start runs, and is not told to dispatch", () => {
  const text = serverInstructions({ readOnly: true });
  assert.match(text, /read-only/);
  assert.doesNotMatch(text, /wopee_dispatch_agent|wopee_dispatch_analysis/);
});

test("instructions never call the free plan a trial", () => {
  for (const readOnly of [false, true])
    assert.doesNotMatch(serverInstructions({ readOnly }), /trial/i);
});
