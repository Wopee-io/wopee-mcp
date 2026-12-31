// Run with: node --test src/tools/shared/secretVariables.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";

import { hasUrlPassword, isSecretKey, maskUrlPasswords, maskVariablesJson, secretKeys, secretsRefusal } from "./secretVariables.ts";

// The upper-case cases of the api's sensitiveVariableKey.spec.js; a disagreement means the two drifted.
test("a key the api masks is a secret", () => {
  for (const key of [
    "TESTING_PASSWORD", "KERBEROS_PASSWORD_ALICE", "DBPASSWORD", "ACCESSTOKEN", "ENCRYPTION_IV", "PIN2",
    "LOGIN_PASS", "MY_AUTH", "KERBEROS_AUTH_SERVERS", "USER_PWD", "USERPASS", "LOGINPIN", "SMSOTP", "OTPCODE",
    "MFACODE", "AUTHHEADER", "JWTVALUE", "TOTPSEED", "HASHSALT", "OTP_CODE", "WOPEE_API_KEY", "MONKEY_KEY",
    "PASSWORDLESS_SECRET", "SECRET_SANTA_TOKEN", "TOKEN_URL_SECRET", "SECRET_VALUE",
  ]) assert.equal(isSecretKey(key), true, key);
});

test("a key the api shows is not", () => {
  for (const key of [
    "BASE_URL", "TESTING_USERNAME", "WOPEE_DEVICE", "WOPEE_BROWSER", "DELIVERY_DATE", "SHIPPING_ADDRESS",
    "AUTHOR_NAME", "PASSENGER_NAME", "CONCERT_VENUE", "HASHTAG", "ACCESSIBILITY_MODE", "PASSPORT_COUNTRY",
    "API_TOKEN_URL", "PASSWORDLESS", "SECRET_SANTA", "MONKEY", "SESSION_TIMEOUT", "PASSWORD_MIN_LENGTH",
    "MFA_ENABLED", "KEYLESS_ENTRY", "TURKEY_SLICES", "KERBEROS_PRINCIPAL", "KERBEROS_SSO",
  ]) assert.equal(isSecretKey(key), false, key);
});

const PROJECT = "https://cmd.example/tests?projectId=p-1";

test("the refusal names the variables and links to the project's Environment Variables", () => {
  const refusal = secretsRefusal(["TESTING_PASSWORD", "API_TOKEN"], { projectUrl: PROJECT });
  assert.match(refusal, /TESTING_PASSWORD, API_TOKEN would hold/);
  assert.ok(refusal.includes(`${PROJECT}&settings=env_variables\n`), refusal);
});

test("for one analysis the refusal links to that analysis, whose own value wins over the project's", () => {
  const refusal = secretsRefusal(["API_TOKEN"], { projectUrl: PROJECT, suiteUuid: "suite-1" });
  assert.ok(refusal.includes(`${PROJECT}&tab=ANALYSIS&analysisId=suite-1&step=inputs\n`), refusal);
});

test("without a link the refusal still says where in Commander", () => {
  assert.match(secretsRefusal(["API_TOKEN"], { projectUrl: null }), /More › Settings › Environment Variables/);
  assert.match(secretsRefusal(["API_TOKEN"], { projectUrl: null, suiteUuid: "s" }), /Variables of this analysis/);
});

test("only the secret variables are named, each once", () => {
  const variables = [
    { key: "BASE_URL", value: "https://staging.example.com" },
    { key: "API_TOKEN", value: "tok_123" },
    { key: "API_TOKEN", value: "tok_456" },
  ];
  assert.deepEqual(secretKeys(variables), ["API_TOKEN"]);
});

test("a password inside a URL is a secret whatever the key", () => {
  const refused = (value: string) => secretKeys([{ key: "BASE_URL", value }]).length > 0;
  assert.equal(refused("https://user:hunter2@staging.example.com"), true);
  assert.equal(refused("https://bob@example.com:hunter2@staging.example.com"), true);
  assert.equal(refused("https:///bob:hunter2@staging.example.com"), true);
  assert.equal(refused("https://staging.example.com:8443/a@b"), false);
  assert.equal(refused("https://staging.example.com/?next=a:b@c"), false);
});

// The hosted server is one process: a slow check of one value would stall every user.
test("a value as long as a request may be is checked at once", () => {
  for (const part of ["a", "://", "://a:", ":", "://a:b"]) {
    const value = part.repeat(Math.floor(1_000_000 / part.length));
    const started = performance.now();
    hasUrlPassword(value);
    maskUrlPasswords(value);
    isSecretKey(value.toUpperCase());
    assert.ok(performance.now() - started < 1000, part);
  }
});

test("a read masks the password of a URL and nothing else", () => {
  assert.equal(maskUrlPasswords("https://bob:hunter2@s.io/a?b=c"), "https://bob:***@s.io/a?b=c");
  const variables = [
    { key: "BASE_URL", value: "https://bob:hunter2@s.io", sourceType: "static" },
    { key: "HOST", value: "https://s.io:8443" },
    { key: "EMAIL", value: "bob@s.io" },
  ];
  assert.deepEqual(JSON.parse(maskVariablesJson(JSON.stringify(variables))), [
    { ...variables[0], value: "https://bob:***@s.io" },
    variables[1],
    variables[2],
  ]);
});

test("no secrets without variables, or when a stored secret comes back masked", () => {
  assert.deepEqual(secretKeys(undefined), []);
  assert.deepEqual(secretKeys([]), []);
  assert.deepEqual(secretKeys([{ key: "TESTING_PASSWORD", value: "***" }]), []);
});
