// Run with: node --test src/tools/shared/verdictIntegrity.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";

import { parseVerdictIntegrity, verdictGateLines } from "./verdictIntegrity.ts";

const FABRICATION = JSON.stringify({
  shadowVerdict: "FAILED",
  gates: [
    {
      gate: "fabrication",
      evidence: "step 4 claims a price the page never showed",
    },
  ],
});

test("parses the JSON the api stores", () => {
  assert.deepEqual(parseVerdictIntegrity(FABRICATION), {
    shadowVerdict: "FAILED",
    gates: [
      {
        gate: "fabrication",
        evidence: "step 4 claims a price the page never showed",
      },
    ],
  });
});

test("absent or unreadable JSON is null, never a throw", () => {
  assert.equal(parseVerdictIntegrity(null), null);
  assert.equal(parseVerdictIntegrity(undefined), null);
  assert.equal(parseVerdictIntegrity(""), null);
  assert.equal(parseVerdictIntegrity("{not json"), null);
  assert.equal(parseVerdictIntegrity("42"), null);
});

test("drops gates without a name and evidence that is not text", () => {
  const parsed = parseVerdictIntegrity(
    JSON.stringify({
      shadowVerdict: "FAILED",
      gates: [{ evidence: "x" }, { gate: "evidence-floor", evidence: 3 }],
    }),
  );
  assert.deepEqual(parsed, {
    shadowVerdict: "FAILED",
    gates: [{ gate: "evidence-floor", evidence: null }],
  });
});

test("a flagged run names each gate, its evidence, and the verdict the gates gave", () => {
  const lines = verdictGateLines({
    integrityFlagged: true,
    verdictIntegrity: FABRICATION,
  });

  assert.deepEqual(lines, [
    "Verdict gate disagreed (the gates' verdict: FAILED):",
    "- fabrication: step 4 claims a price the page never showed",
  ]);
});

test("a run the gates agreed with says nothing", () => {
  assert.deepEqual(
    verdictGateLines({
      integrityFlagged: false,
      verdictIntegrity: FABRICATION,
    }),
    [],
  );
  assert.deepEqual(
    verdictGateLines({ integrityFlagged: null, verdictIntegrity: null }),
    [],
  );
});

test("a flagged run whose JSON is unreadable still says the gate disagreed", () => {
  assert.deepEqual(
    verdictGateLines({ integrityFlagged: true, verdictIntegrity: "{broken" }),
    ["Verdict gate disagreed (no gate details were recorded)."],
  );
});
