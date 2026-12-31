// The tool's description per server. No runtime imports (loads under `node --test`).

/** The local server connects with a project API key, which can belong to another project. */
export const LOCAL_DESCRIPTION =
  "Verify that Wopee.io is connected: returns the project name and UUID, app URL, plan, steps left, reset time and the Commander link for the project of WOPEE_API_KEY, and names the problem when the key belongs to another project than WOPEE_PROJECT_UUID, the UUID is missing or the key is rejected. Read-only, takes no input. Call it as the last step of a setup and whenever a tool answers Not Authorised!.";

/** The hosted server connects through OAuth: no key, and the connection picks the project. */
export const REMOTE_DESCRIPTION =
  "Verify that Wopee.io is connected: returns the project name and UUID, app URL, plan, steps left, reset time and the Commander link for the project this connection works in, with a link to its Environment Variables, where the user sets or changes a password or other secret, and says when the connection was refused. Read-only, takes no input. Call it as the last step of a setup and whenever a tool answers Not Authorised!.";
