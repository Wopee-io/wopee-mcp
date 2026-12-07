// Run with: node --test src/tools/wopee_create_blank_suite/name.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";

import { CreateBlankAnalysisSuite } from "../shared/gql-queries.ts";
import { isUnknownNameArgument, withSuiteName } from "./name.ts";

test("adds the name variable and argument to the create mutation", () => {
  const named = withSuiteName(CreateBlankAnalysisSuite);
  assert.match(named, /mutation CreateBlankAnalysisSuite\(\$projectUuid: ID!, \$name: String\)/);
  assert.match(named, /createBlankAnalysisSuite\(projectUuid: \$projectUuid, name: \$name\)/);
});

test("leaves the unnamed mutation as it was", () => {
  assert.doesNotMatch(CreateBlankAnalysisSuite, /\$name/);
});

test("recognises only the API's unknown-name rejection", () => {
  assert.equal(
    isUnknownNameArgument(new Error('HTTP 400: Unknown argument "name" on field "Mutation.createBlankAnalysisSuite".')),
    true,
  );
  assert.equal(isUnknownNameArgument(new Error("Not Authorised!")), false);
  assert.equal(isUnknownNameArgument(new Error("Analysis name must be 100 characters or fewer")), false);
  assert.equal(isUnknownNameArgument(undefined), false);
});
