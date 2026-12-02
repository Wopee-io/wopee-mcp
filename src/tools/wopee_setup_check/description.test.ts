// Run with: node --test src/tools/wopee_setup_check/description.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";

import { LOCAL_DESCRIPTION, REMOTE_DESCRIPTION } from "./description.ts";

test("the hosted description names the connection, not an API key", () => {
  assert.doesNotMatch(REMOTE_DESCRIPTION, /WOPEE_|API key|trial/i);
  assert.match(REMOTE_DESCRIPTION, /the project this connection works in/);
});

test("the local description keeps the key and UUID mismatch cases", () => {
  assert.match(LOCAL_DESCRIPTION, /WOPEE_API_KEY/);
  assert.match(LOCAL_DESCRIPTION, /WOPEE_PROJECT_UUID/);
});
