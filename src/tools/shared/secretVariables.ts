// Secret values never travel over a remote connection: the chat client would keep them, and the
// OpenAI plugin rules forbid collecting them (4.2b). The user sets them in Commander instead.
// No runtime imports (loads under `node --test`).

/** Where a user sets a secret, as the tools and their descriptions name it. */
export const COMMANDER_VARIABLES =
  "Commander, with the Environment Variables link wopee_setup_check returns";

// Port of the api's src/utils/sensitiveVariableKey.js, which masks the same keys on read. Keep the
// two equal, so a value that reads as "***" is also one that cannot be written here.
const SENSITIVE_WORDS = [
  "AUTHORIZATION",
  "BEARER",
  "CERTIFICATE",
  "COOKIE",
  "CREDENTIAL",
  "ENCRYPT",
  "OAUTH",
  "PASSCODE",
  "PASSPHRASE",
  "PASSWD",
  "PASSWORD",
  "PINCODE",
  "PRIVATE",
  "SECRET",
  "SECURITY",
  "SESSIONID",
  "TOKEN",
];
// Short ones hide inside ordinary words, so they match a whole part of the key, or its end or start.
const SENSITIVE_PARTS = ["ACCESS", "CERT", "IV", "SESSION", "SIGNING"];
const SENSITIVE_SUFFIXES = ["AUTH", "HASH", "JWT", "KEY", "MFA", "OTP", "PASS", "PIN", "PWD", "SALT", "SEED"];
const SENSITIVE_PREFIX = /^(?:AUTH(?!OR)|JWT|MFA|OTP|PWD|TOTP)/;
const ORDINARY_WORDS =
  /(?<![A-Z])(?:[A-Z]*LESS|MONKEY|DONKEY|TURKEY|HOCKEY|JOCKEY|WHISKEY|SECRET[ _]?SANTA)(?![A-Z])/g;
// A last part that names a setting of the secret, not the secret (API_TOKEN_URL).
const HARMLESS_LAST_PARTS = [
  "DOMAIN",
  "ENABLED",
  "ENDPOINT",
  "EXPIRY",
  "HOST",
  "LENGTH",
  "LIFETIME",
  "PORT",
  "TIMEOUT",
  "TTL",
  "URI",
  "URL",
];

/** Whether a variable of this name holds a secret. Keys are upper case here (AdditionalVariableSchema). */
export function isSecretKey(key: string): boolean {
  const parts = key.split(/[^A-Z]+/).filter(Boolean);
  if (HARMLESS_LAST_PARTS.includes(parts.at(-1) ?? "")) return false;
  const kept = key.replace(ORDINARY_WORDS, "");
  if (SENSITIVE_WORDS.some((word) => kept.includes(word))) return true;
  return kept
    .split(/[^A-Z]+/)
    .some(
      (part) =>
        SENSITIVE_PARTS.includes(part) ||
        SENSITIVE_SUFFIXES.some((suffix) => part.endsWith(suffix)) ||
        SENSITIVE_PREFIX.test(part),
    );
}

/** What the api returns for a stored secret. Written back, it keeps the stored value. */
const MASKED_VALUE = "***";

/**
 * Whether the text has a URL that carries a password, e.g. https://user:password@staging.example.com.
 * The pattern starts at "://", not at the scheme: a scheme in front makes a long run of letters
 * take quadratic time, and the hosted server is one process for every user.
 */
export const hasUrlPassword = (text: string): boolean =>
  /:\/\/+[^\s/?#:]*:[^\s/?#]+@/.test(text);

/** The text with the password of every URL in it as "***". */
export const maskUrlPasswords = (text: string): string =>
  text.replace(/(:\/\/+[^\s/?#:]*:)[^\s/?#]+@/g, `$1${MASKED_VALUE}@`);

/** The api's variables JSON with URL passwords masked: the api masks by the variable's name only. */
export function maskVariablesJson(json: string): string {
  try {
    // Value by value: over the whole text a match could run from one value into the next.
    return JSON.stringify(
      JSON.parse(json, (_key, value) => (typeof value === "string" ? maskUrlPasswords(value) : value)),
    );
  } catch {
    return maskUrlPasswords(json);
  }
}

type Variable = { key: string; value: string };

/** The names of the variables that hold a secret, each once. */
export function secretKeys(
  variables: readonly Variable[] | null | undefined,
): string[] {
  const keys = (variables ?? [])
    .filter(
      ({ key, value }) =>
        value !== MASKED_VALUE && (isSecretKey(key) || hasUrlPassword(value)),
    )
    .map(({ key }) => key);
  return [...new Set(keys)];
}

/**
 * Why a remote call with these secrets is refused, and where the user sets them: the project's
 * variables, or an analysis's own when the call names one. Names the keys only, never a value.
 */
export function secretsRefusal(
  keys: string[],
  { projectUrl, suiteUuid }: { projectUrl: string | null; suiteUuid?: string | null },
): string {
  const where = suiteUuid
    ? projectUrl
      ? `in the Variables of this analysis: ${projectUrl}&tab=ANALYSIS&analysisId=${suiteUuid}&step=inputs`
      : "in Commander, in the Variables of this analysis"
    : projectUrl
      ? `in the project's Environment Variables: ${projectUrl}&settings=env_variables`
      : "in Commander (More › Settings › Environment Variables)";
  return [
    `Refused, nothing was saved or started: ${keys.join(", ")} would hold a secret value, and this connection does not accept secrets.`,
    `Ask the user to set it ${where}`,
    "They sign in to Commander if asked, and need to be an admin of the project. The value never goes in this chat.",
    "When the user says it is set, check with wopee_fetch_variables that the variable exists (a secret reads as \"***\", also inside a URL), then go on without sending it: runs and analyses use the value from Commander.",
  ].join("\n");
}

/** Why a remote call with a password in its starting URL is refused, and what to do instead. */
export const startingUrlRefusal = (projectUrl: string | null): string =>
  [
    "Refused, nothing was started: startingUrl carries a password, and this connection does not accept secrets.",
    "Call again with a startingUrl without the user name and password, or leave startingUrl out to use the stored one (the project's app URL, or on a rerun the analysis's own).",
    `If the app needs them in its URL, a project admin sets that URL in the project's General settings in Commander${projectUrl ? `: ${projectUrl}&settings=general_settings` : " (More › Settings › General)"}`,
    "The password never goes in this chat.",
  ].join("\n");
