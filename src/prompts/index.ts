import { fetchProjectSummary } from "./fetch_project_summary/index.js";
import { fetchTestResults } from "./fetch_test_results/index.js";
import { runTest } from "./run_test/index.js";
import { testIssue } from "./test_issue/index.js";

export const PROMPTS = [fetchProjectSummary, fetchTestResults, runTest, testIssue];

/** Prompts that start runs or change tests: a read-only connection is not offered them. */
export const WRITE_PROMPTS: ReadonlySet<string> = new Set([runTest.name, testIssue.name]);
