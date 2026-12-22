// Run with: node --test src/utils/progress.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";

import { progressReporter } from "./progress.ts";

type Sent = { params: { progress: number; total?: number; message?: string; progressToken: string | number } };

test("reports rising seconds to a client that asked for progress", () => {
  const sent: Sent[] = [];
  const report = progressReporter(
    { _meta: { progressToken: 0 }, sendNotification: async (n) => void sent.push(n) },
    900,
  );
  report(0, "first");
  report(300, "same second");
  report(10_000, "second");
  assert.deepEqual(
    sent.map((n) => n.params),
    [
      { progressToken: 0, progress: 0, total: 900, message: "first" },
      { progressToken: 0, progress: 10, total: 900, message: "second" },
    ],
  );
});

test("sends nothing to a client that did not ask, and survives a failed send", async () => {
  let calls = 0;
  const sendNotification = async () => {
    calls++;
    throw new Error("connection closed");
  };
  progressReporter({ sendNotification }, 50)(0, "x");
  progressReporter(undefined, 50)(0, "x");
  assert.equal(calls, 0);
  progressReporter({ _meta: { progressToken: "t" }, sendNotification }, 50)(0, "x");
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(calls, 1);
});
