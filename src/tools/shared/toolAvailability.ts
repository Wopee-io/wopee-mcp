// Which tools a server offers to its connection. Only type imports, so it loads under
// `node --test` in strip-only mode.
import type { ToolName } from "./types.js";

/**
 * The project chat. The api serves it only to a signed-in Commander user and refuses a project API
 * key and a remote MCP connection alike, so offering it anywhere else would only fail.
 */
export const COMMANDER_ONLY_TOOLS: ReadonlySet<string> = new Set<`${ToolName}`>([
  "wopee_send_chat_message",
  "wopee_read_chat_history",
]);

/**
 * The visual run tools. A check compares a screenshot from the user's machine: the local server
 * reads the file, and over a remote connection the agent uploads it. The Assistant can do
 * neither, and the tools around the check are of no use without it.
 */
export const OUTSIDE_COMMANDER_TOOLS: ReadonlySet<string> = new Set<`${ToolName}`>([
  "wopee_start_visual_run",
  "wopee_check_visual",
  "wopee_fetch_visual_run",
  "wopee_finish_visual_run",
]);

export interface Connection {
  /** Commander's Assistant: the stdio server run with the user's session token. */
  insideCommander: boolean;
  /** Gets only the tools that change nothing; the api enforces the same. */
  readOnly: boolean;
}

/** Whether a server for this connection offers the tool. */
export const offersTool = (
  name: string,
  { writes }: { writes: boolean },
  { insideCommander, readOnly }: Connection,
): boolean =>
  !(insideCommander ? OUTSIDE_COMMANDER_TOOLS : COMMANDER_ONLY_TOOLS).has(name) &&
  !(readOnly && writes);
