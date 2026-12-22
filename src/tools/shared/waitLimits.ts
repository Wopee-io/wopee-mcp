// How long a wait tool may hold one call. No imports, so it loads under `node --test`.

// Returns inside the shortest known client limit (about 60 s).
export const DEFAULT_TIMEOUT_SECONDS = 50;
export const MAX_TIMEOUT_SECONDS = 1200;
// The remote server answers in one HTTP response with nothing sent before it, which proxies and
// chat clients cut off after a few minutes (Claude: 240 s).
export const MAX_REMOTE_TIMEOUT_SECONDS = 200;

export const TIMEOUT_DESCRIPTION = `How long to wait before returning "still running" (default ${DEFAULT_TIMEOUT_SECONDS}, max ${MAX_TIMEOUT_SECONDS}; over a remote connection at most ${MAX_REMOTE_TIMEOUT_SECONDS}). Keep it under your client's tool-call limit. If you cannot call the tool again and again until it finishes, ask for a longer wait: 200, or 900 in a client without a short limit, such as Claude Code`;

export function waitSeconds(asked: number | undefined, { remote }: { remote: boolean }): number {
  const seconds = asked ?? DEFAULT_TIMEOUT_SECONDS;
  return remote ? Math.min(seconds, MAX_REMOTE_TIMEOUT_SECONDS) : seconds;
}
