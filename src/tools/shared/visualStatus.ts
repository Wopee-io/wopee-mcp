// What a visual check's status means, in the words the agent should report it with. No runtime
// imports, so it loads under `node --test` in strip-only mode.

export const VISUAL_STATUS_MEANING: Record<string, string> = {
  ok: "Matches the baseline: a pass.",
  new: "No baseline existed for this trackName and environment, so this screenshot became the baseline. Nothing was compared: not a pass and not a fail.",
  unresolved:
    "Differs from the baseline. It waits for a person to approve or reject it in Commander (url): not a pass and not a fail yet. Report the difference with the link.",
  approved: "A person approved this screenshot in Commander: a pass.",
  autoApproved:
    "Approved automatically, because the same difference was approved before: a pass.",
  failed: "Rejected in Commander: a fail.",
};

/** Every status with its meaning, for a tool description. */
export const VISUAL_STATUS_GUIDE = Object.entries(VISUAL_STATUS_MEANING)
  .map(([status, meaning]) => `${status}: ${meaning}`)
  .join(" ");
