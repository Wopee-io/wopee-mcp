---
name: wopee
description: Test web apps with Wopee.io's AI testing agent through the `wopee` MCP server. Use when the user asks to "test my app", "run the Wopee tests", "run the login test", "did the tests pass?", "how many tests do I have?", "which tests never ran?", "generate tests for my app", "file the failed test as an issue", "check this screenshot against the baseline" or "set up Wopee.io", or names Wopee.io, Wopee or Commander in a testing request.
---

# Wopee.io

Wopee.io tests web apps with an AI testing agent that runs in the cloud: it explores the app, writes user stories and test cases, runs them in a real browser and gives a verdict. You drive it through the `wopee` MCP server: 21 tools named `wopee_*` and 4 prompts. It can also compare screenshots you already have with their baselines (visual testing). Everything happens in one Wopee.io project, the one set by `WOPEE_PROJECT_UUID`; only `wopee_search_docs` needs no project.

## Setup

If the `wopee` MCP server is not connected (no `wopee_*` tools are available), fetch and follow:

https://wopee.io/agent-setup/prompt.md

Do not write a config from memory. Never ask the user to paste their API key into the chat.

## Start with the inventory

Call `wopee_fetch_test_inventory` first. It is read-only and answers "what do I have": every analysis (`A001`, `A002`, ...) with all its test cases (`US001:TC001`) and the latest status of each, including `NOT_RUN` (never run, or refused by Strict mode when it has an `executedTestCaseUuid`). Use it for totals and complete lists; the two execution tools return only tests that have run.

- `UNKNOWN` means the run history could not be read; do not report those tests as not run.
- `verdictGateDisagreed: true` on a `PASSED` test: report it next to the pass.
- Zero tests: the project has no analysis yet. See "No tests yet".

## Run a test case

1. Find the test case that matches the request: `wopee_fetch_test_inventory`, or `wopee_fetch_artifact` with type `USER_STORIES` on the analysis suite. Match on intent, not exact words.
2. Show the user the analysis, the test case identifier and a one-line description, and ask "Run this test?". Never dispatch without a yes.
3. Call `wopee_dispatch_agent` with the **analysis** suite UUID, the analysis identifier and `testCases: [{ userStoryId, testCaseId }]`. Below the Premium plan it takes one test case per call; dispatch several one by one. Each project accepts one dispatch every 10 seconds; the server retries rate-limit answers itself. A test case without steps runs as it is: the agent follows its description and the run records its steps. Do not generate steps first. To keep a test case intent-only (no steps saved), set `stepsGenerationRequested: false` on it.

The `run-test` prompt walks through the same steps.

## Poll for the verdict

`wopee_dispatch_agent` returns at once with run handles (`executedTestCaseUuid`, `runName`), not a result. Do not report a pass or fail from it.

- Poll `wopee_fetch_recent_executions` (or `wopee_fetch_executed_test_cases` with the analysis suite UUID) every 30-60 seconds. A test run usually takes a few minutes.
- The verdict is `PASSED`, `FAILED`, `INCOMPLETE` or `NOT_RUN`. `INCOMPLETE` means the run never established a result (for example an infrastructure error); it says nothing about the app. `NOT_RUN` means Strict mode refused the test case because it needs AI: give the reason from its report, and ask the user before you run it in the mode the report names (`executionMode` on `wopee_dispatch_agent`).
- While there is no verdict yet, the status is `IN_QUEUE` or `IN_PROGRESS`. Runs in a project queue one after another.
- Fetch results with the analysis suite UUID that `wopee_dispatch_agent` and `wopee_fetch_recent_executions` print (`analysisSuiteUuid`), never a run's own suite UUID.
- If you stop waiting, tell the user the run is still going and that you can check again.

## Read results

Report the verdict per test case with the agent's report in one or two sentences: what it did, and for a failure the failing step and expected vs actual. `wopee_fetch_recent_executions` shows only the start of each report; for the full report call `wopee_fetch_executed_test_cases` with the run's `analysisSuiteUuid`, analysis identifier and `executedTestCaseUuid`. When a verdict gate disagreed with a pass, say so next to the pass and name the gate and its evidence. Use the `fetch-test-results` prompt for a table of the latest results per analysis. Commander (https://cmd.wopee.io) shows each run with screenshots.

## File failures

After a `FAILED` verdict, offer to file it. On a yes, call `wopee_create_github_issue` with a title, your summary as `body`, and the run's `executedTestCaseUuid`; Wopee.io adds the failing step, expected vs actual, the screenshot and a link to the run. It needs a GitHub repository connected to the project. Do not file `INCOMPLETE` or `NOT_RUN` runs as app bugs.

## No tests yet

`wopee_dispatch_analysis` creates an analysis suite and starts a crawl that explores the app and generates user stories and test cases.

- `startingUrl`: the app to analyze. Leave it out to use the app URL in the project settings (`wopee_setup_check` shows it).
- `cookiesPreference`: `ACCEPT_ALL`, `DECLINE_ALL` or `IGNORE`. Anything else goes in `additionalInstructions` and `additionalVariables`.
- The app needs a login: ask the user to set `TESTING_USERNAME` and `TESTING_PASSWORD` of a test account in Commander (More › Settings › Environment Variables). Never ask for a password in the chat.
- No public URL? Offer a demo app: `https://dronjo.wopee.io` or `https://www.saucedemo.com`. Say that it uses the free first analysis too.
- Ask before you start it: it uses steps of the user's plan, and the free plan has 50. On the free plan the first analysis of the account uses none.
- It returns at once. Call `wopee_wait_for_analysis` with its suite UUID, and again while it answers "still running"; an analysis takes 5-10 minutes or more. If your client has no short tool-call limit, pass `timeoutSeconds: 900`. Do not dispatch it again while it runs.
- `PAUSED` means the crawl waits for a person at a login, a code or a CAPTCHA: give the user the Commander link right away.
- When the answer lists runs that Wopee.io started by itself, get their verdicts with `wopee_wait_for_execution` and those run UUIDs.
- To build tests from the user's own spec instead, create a suite with `wopee_create_blank_suite`, then `wopee_generate_artifact` (`APP_CONTEXT` first, then `USER_STORIES_WITH_TEST_CASES`) or `wopee_update_artifact` with your own content.

## Check screenshots visually

When the user wants a screenshot compared with its baseline (for example one you took with Playwright), use the visual tools.

1. `wopee_start_visual_run` with a `name` (and `branch`, default `master`). Each call opens a new run; keep its `runId`.
2. `wopee_check_visual` for each PNG: `runId`, `scenario`, `step` and `imagePath`, a file inside the workspace. The image is uploaded to Wopee.io. Over a remote connection the tool takes `index` instead: first run the `upload.command` that `wopee_start_visual_run` returned for the PNG, with an index you pick, then check that index. Uploads end at `upload.expiresAt`; after that, start a new run.
3. `wopee_finish_visual_run` with the `runId` when every screenshot is checked. It returns counts by status and the run's Commander link.

Report each status as the tool's `meaning` says. `ok` and `approved` are passes and `failed` is a fail. `new` (no baseline yet) and `unresolved` (differs from the baseline) are neither a pass nor a fail: both wait for a person to approve or reject them in Commander, so give the `url`. A `new` screenshot becomes the baseline only once approved; until then every check of that step stays `new`. After the user reviews in Commander, call `wopee_finish_visual_run` again to count the decisions. To read a run without closing it (is it still open, what is its pass rate), call `wopee_fetch_visual_run`; it has no counts by status. `wopee_start_visual_run` refuses a `runId` the project does not have and opens nothing. Screenshots taken on the user's machine rarely match baselines taken in CI; compare local screenshots with local baselines.

## Change tests and settings

- Ask before every write tool (the `write` rows in the table below).
- `wopee_generate_artifact` with `USER_STORIES_WITH_TEST_CASES`, with `TEST_CASE_STEPS`, or with `TEST_CASES` in `mode: CREATE` replaces existing tests and their run history. Use them on an existing suite only when the user asks for exactly that, and scope them with `selectedUserStories` / `selectedTestCases`. `TEST_CASES` in the default `UPDATE` mode keeps existing tests.
- `wopee_update_artifact` replaces the whole file; fetch it first and send the full new content.
- To point the tests at another environment, set a variable such as `BASE_URL` with `wopee_update_variables` (project or analysis level; merges, never deletes). Over a remote connection it refuses variables named like a secret (`TESTING_PASSWORD`, `API_KEY`) and URLs that carry a password: give the user the Commander link from its answer (or from `wopee_setup_check`) to set or change them there, never in the chat.

## When a call fails

- `[USAGE_LIMIT_EXCEEDED]`: the user's plan limit is reached. The message says when the session resets. Do not retry before then; tell the user, who can check usage or upgrade in Commander.
- `[AUTH_ERROR]`, `Not Authorised!` or `HTTP 401`/`403`: the API key does not match the project in `WOPEE_PROJECT_UUID`, or a suite UUID belongs to another project. Retrying will not help; call `wopee_setup_check` to see which project the key belongs to, then ask the user to check the key and project UUID in their MCP config (https://docs.wopee.io/guides/api-keys/).
- `[RATE_LIMITED]`: wait 10 seconds and try once more.
- `[NETWORK_ERROR]` or `HTTP 5xx`: retry once after a minute, then report it.
- Anything else: search the docs with `wopee_search_docs` and the error text, or read https://docs.wopee.io/guides/wopee-mcp/troubleshooting/

## Localhost cannot be reached

The testing agent runs in Wopee.io's cloud, so `localhost`, `127.0.0.1` and private network addresses do not work as the app URL. Ask for a public or staging URL. Private apps need Wopee.io's enterprise connectivity, which the user arranges with Wopee.io.

## Reference

The table is generated from the server's tool and prompt definitions.

<!-- generated:tools start (npm run skill) -->

### Tools (21)

| Tool | Access | What it does |
| --- | --- | --- |
| `wopee_create_blank_suite` | write | Create a new empty analysis suite in the current project. |
| `wopee_fetch_analysis_suites` | read | List all analysis suites in the current project. |
| `wopee_fetch_executed_test_cases` | read | Retrieve results of test cases executed by the autonomous agent. |
| `wopee_fetch_recent_executions` | read | Fetch the most recent test case executions for the current project (up to 20, newest first). |
| `wopee_fetch_test_inventory` | read | The authoritative tool for how many tests exist and their latest status. |
| `wopee_wait_for_execution` | read | Wait for runs started with wopee_dispatch_agent to finish and return their verdicts, so the user gets the result in the same conversation. |
| `wopee_wait_for_analysis` | read | Wait for an analysis started with wopee_dispatch_analysis to finish and return its result: whether the crawl worked, whether test cases are ready, and the runs Wopee.io started from them. |
| `wopee_fetch_variables` | read | Read the run-time variables (additionalVariables) that drive analysis/agent runs, at either level. |
| `wopee_update_variables` | write | Upsert the run-time variables (additionalVariables) that drive analysis/agent runs, at either level. |
| `wopee_setup_check` | read | Verify that Wopee.io is connected: returns the project name and UUID, app URL, plan, steps left, reset time and the Commander link for the project of WOPEE_API_KEY, and names the problem when the key belongs to another project than WOPEE_PROJECT_UUID, the UUID is missing or the key is rejected. |
| `wopee_dispatch_analysis` | write | Create a new analysis suite AND dispatch an AI crawling agent in one step. |
| `wopee_dispatch_agent` | write | Dispatch an autonomous AI agent to execute specific test cases. |
| `wopee_fetch_artifact` | read | Retrieve a specific test artifact from a suite. |
| `wopee_update_artifact` | write | Create or overwrite a test artifact in a suite with caller-supplied content. |
| `wopee_generate_artifact` | write | Generate AI-powered test artifacts for a suite using the Wopee.io AI engine. |
| `wopee_create_github_issue` | write | Create a new GitHub issue in the project's connected repository. |
| `wopee_search_docs` | read | Search the Wopee.io documentation (docs.wopee.io, from its llms-full.txt) and return the best matching sections with their page URL. |
| `wopee_start_visual_run` | write | Open a visual testing run in Wopee.io Commander, the first of three steps: wopee_start_visual_run, then wopee_check_visual for each screenshot, then wopee_finish_visual_run. |
| `wopee_check_visual` | write | Compare a PNG screenshot from the workspace with its baseline in Wopee.io Commander, in a run opened by wopee_start_visual_run. |
| `wopee_fetch_visual_run` | read | Read a visual run without closing it: its name, branch, status (IN_PROGRESS while open, FINISHED once closed) and passRate, the percent of its scenarios that pass, as Wopee.io Commander shows it. |
| `wopee_finish_visual_run` | write | Close a visual run opened by wopee_start_visual_run, once every screenshot is checked. |

### Prompts (4)

| Prompt | What it does |
| --- | --- |
| `fetch-project-summary` | Fetch project summary in pre-formatted markdown tables |
| `fetch-test-results` | Fetch and display test execution results for analysis suites |
| `run-test` | Workflow for running a test — discovers existing suites, finds a matching test case, confirms before dispatching. |
| `test-issue` | Test a ticket from an issue tracker (Jira, Linear, GitHub Issues and others) and post the verdict back on it. |

<!-- generated:tools end -->

Full tool reference: https://docs.wopee.io/guides/wopee-mcp/
First test, step by step: https://docs.wopee.io/guides/wopee-mcp/first-test/
