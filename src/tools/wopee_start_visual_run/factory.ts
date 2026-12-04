import { randomInt } from "node:crypto";
import type { WopeeStartVisualRunInput } from "./schema.js";

/** The branch the Wopee.io SDKs use when WOPEE_BRANCH_NAME is unset. */
export const DEFAULT_BRANCH = "master";

const ALPHABET = "abcdefghijklmnopqrstuvwxyz0123456789";
const pad = (n: number) => String(n).padStart(2, "0");

/**
 * `name` made unique and readable, e.g. "Checkout 2026-12-04 13:05 k3f9". The api reuses any run
 * with the same project, name and branch, even a finished one, so a plain name would append to it.
 */
export const uniqueRunName = (name: string, now = new Date()): string => {
  const date = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const time = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
  const suffix = Array.from(
    { length: 4 },
    () => ALPHABET[randomInt(ALPHABET.length)],
  ).join("");
  return `${name} ${date} ${time} ${suffix}`;
};

/**
 * Variables for createIntegrationSuite. With `suiteUuid` the api returns that run and ignores the
 * name; when the project has no such run it opens one under the name, which is unique anyway.
 */
export const createStartVisualRunInput = (
  input: WopeeStartVisualRunInput,
  projectUuid: string,
  now?: Date,
) => ({
  projectUuid,
  name: uniqueRunName(input.name, now),
  // The api reads the branch from here even when it joins a run, so it is always sent.
  suiteIntegrationConfig: { branchName: input.branch ?? DEFAULT_BRANCH },
  ...(input.runId ? { suiteUuid: input.runId } : {}),
});
