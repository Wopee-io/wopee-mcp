// Pure formatting of the wopee_setup_check answer (loads under `node --test`).

export type SetupCheckData = {
  projectUuid: string;
  projectName: string;
  appUrl?: string | null;
  plan: string;
  stepsLeft?: number | null;
  stepsLimit?: number | null;
  resetAt?: string | null;
  commanderUrl: string;
};

// The names Commander shows. The free plan never expires, so its id's "trial" never reaches the user.
const PLAN_NAMES: Record<string, string> = {
  FREE_TRIAL: "Free",
  STARTER: "Starter",
  BASIC: "Basic",
  PREMIUM: "Premium",
  ENTERPRISE: "Enterprise",
  ADMIN: "Admin (no limits)",
};

/** The plan's display name; an id this list does not know yet reads "NEW_PLAN" → "New Plan". */
export function planName(plan: string): string {
  return (
    PLAN_NAMES[plan] ??
    plan
      .split("_")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(" ")
  );
}

const steps = (d: SetupCheckData): string => {
  if (d.stepsLeft == null) return "unlimited or not metered";
  const of = d.stepsLimit == null ? "" : ` of ${d.stepsLimit}`;
  const reset = d.resetAt ? `, resets ${d.resetAt}` : "";
  return `${d.stepsLeft}${of} left${reset}`;
};

/** The "you're connected" answer, or the mismatch when the key's project is not the configured one. */
export function formatSetupCheck(
  d: SetupCheckData,
  configuredUuid: string | null,
  { remote = false }: { remote?: boolean } = {},
): string {
  const lines = [
    `Project: ${d.projectName} (${d.projectUuid})`,
    `App URL: ${d.appUrl || "not set"}`,
    `Plan: ${planName(d.plan)}`,
    `Steps: ${steps(d)}`,
    `Commander: ${d.commanderUrl}`,
  ];

  if (remote)
    return [
      "CONNECTED: this connection works.",
      ...lines,
      `Environment Variables (passwords and other secrets are set here, by a project admin): ${d.commanderUrl}&settings=env_variables`,
    ].join("\n");

  if (!configuredUuid) {
    return [
      "SETUP INCOMPLETE: WOPEE_PROJECT_UUID is not set, so the other tools have no project to work in.",
      `The API key is valid and belongs to project ${d.projectName}. Set WOPEE_PROJECT_UUID=${d.projectUuid} in the workspace .env (read on every call) or the MCP server's environment (needs a client restart), then run this check again.`,
      ...lines,
    ].join("\n");
  }
  if (configuredUuid.toLowerCase() !== d.projectUuid.toLowerCase()) {
    return [
      "SETUP MISMATCH: the API key belongs to another project than WOPEE_PROJECT_UUID.",
      `WOPEE_PROJECT_UUID is ${configuredUuid}; the key is for ${d.projectName} (${d.projectUuid}). Use the API key of project ${configuredUuid} (Commander: More › Settings › API Keys), or set WOPEE_PROJECT_UUID=${d.projectUuid} to work in ${d.projectName}.`,
      ...lines,
    ].join("\n");
  }
  return ["CONNECTED: the API key works for the configured project.", ...lines].join(
    "\n",
  );
}

export const MISMATCH_FROM_AUTH_ERROR = (uuid: string) =>
  `SETUP MISMATCH: the API key was rejected for project ${uuid}. It is a key of another project, revoked or mistyped. Create or copy an API key of project ${uuid} in Commander (More › Settings › API Keys), set it as WOPEE_API_KEY in the workspace .env (or run "npx -y @wopee-io/init"), then run this check again: https://docs.wopee.io/guides/api-keys/`;

export const REMOTE_CONNECTION_REFUSED =
  "SETUP CHECK FAILED: the api refused this connection. It may have been disconnected. Connect the Wopee.io server again from your MCP client.";

export const MISSING_UUID_NO_KEY_CHECK =
  "SETUP INCOMPLETE: WOPEE_PROJECT_UUID is not set, and this server does not support the full check yet. Set WOPEE_PROJECT_UUID to the project's UUID (Commander: More › Settings › API Keys) and run this check again.";

export const COMMANDER_SESSION =
  "CONNECTED: this server runs inside Commander and signs in as you, not with an API key, so there is no key setup to check.";

export const NEEDS_NEWER_SERVER =
  "The full check (plan, steps left, app URL, Commander link) needs a newer Wopee.io server than the one WOPEE_API_URL points to.";

/** Fallback answer when the api does not know the setupCheck query yet. */
export function formatBasicCheck(
  projectUuid: string,
  analysisCount: number,
): string {
  return [
    `CONNECTED (basic check): the API key can read project ${projectUuid} (${analysisCount} analyses).`,
    NEEDS_NEWER_SERVER,
  ].join("\n");
}

/** True when the api rejected the query because it has no `setupCheck` field. */
export function isUnknownSetupCheck(message: string): boolean {
  return /cannot query field\s+["']?setupCheck/i.test(message);
}
