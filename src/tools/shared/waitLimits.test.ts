// Run with: node --test src/tools/shared/waitLimits.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";

import { waitSeconds } from "./waitLimits.ts";

test("a wait is as long as asked locally, and cut to 200 s over a remote connection", () => {
  assert.equal(waitSeconds(900, { remote: false }), 900);
  assert.equal(waitSeconds(900, { remote: true }), 200);
  assert.equal(waitSeconds(30, { remote: true }), 30);
  assert.equal(waitSeconds(undefined, { remote: false }), 50);
});
