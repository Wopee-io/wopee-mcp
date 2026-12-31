# [1.55.0](https://github.com/Wopee-io/wopee-mcp/compare/v1.54.0...v1.55.0) (2026-12-31)


### Features

refuse secret values over a remote connection([adb129b](https://github.com/Wopee-io/wopee-mcp/commit/adb129b41b8b30854244297650568870abacb862))
Over the hosted server, wopee_update_variables and the additionalVariables
of wopee_dispatch_analysis accepted passwords, API keys and one-time codes,
so the chat client kept them. OpenAI's plugin rules forbid collecting them
(4.2b).

- refuse the whole call when a variable holds a secret, and link to the
  Commander page where the user sets it
- recognize a secret by the variable's name, with the rule the api masks
  variables with, and a password inside a URL
- refuse a startingUrl that carries a password
- mask a password inside a stored URL in wopee_fetch_variables and
  wopee_setup_check
- return the Commander link from wopee_setup_check too, so a user can ask to
  change a password
- say so in the remote tool descriptions, wopee_generate_artifact included
- leave the local server as it is

# [1.54.0](https://github.com/Wopee-io/wopee-mcp/compare/v1.53.0...v1.54.0) (2026-12-28)


### Features

explain test cases that Strict mode refused([4a8e0ad](https://github.com/Wopee-io/wopee-mcp/commit/4a8e0ad88e0d2fb1f24d83ca2f9cdea3ea4bc970))
Strict mode refuses a test case that needs AI instead of handing it to the
AI agent. The run ends with the verdict NOT_RUN, and its report says why and
which mode can run it.

- describe NOT_RUN in the run, wait, results and inventory tools
- ask the user before running a refused test case in another mode
- print a refused run's whole report in the list of recent runs

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>

# [1.53.0](https://github.com/Wopee-io/wopee-mcp/compare/v1.52.0...v1.53.0) (2026-12-28)


### Features

run test cases in Hybrid mode([facd308](https://github.com/Wopee-io/wopee-mcp/commit/facd3085499bfff69702b475d69a9f52eafa999e))
wopee_dispatch_agent accepts HYBRID as executionMode.

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>

# [1.52.0](https://github.com/Wopee-io/wopee-mcp/compare/v1.51.1...v1.52.0) (2026-12-25)


### Features

  **dispatch:**let a run choose its mode([9914cd3](https://github.com/Wopee-io/wopee-mcp/commit/9914cd39d3b9048ca64e9a181613b53d991dcb8c))
Optional executionMode on wopee_dispatch_agent. Left out, the project's Run Mode holds.

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>

## [1.51.1](https://github.com/Wopee-io/wopee-mcp/compare/v1.51.0...v1.51.1) (2026-12-22)


### Bug Fixes

  **tools:**say that the first analysis is free on the Free plan (backlog[#5421](https://github.com/Wopee-io/wopee-mcp/issues/5421)) ([#126](https://github.com/Wopee-io/wopee-mcp/issues/126))([0038051](https://github.com/Wopee-io/wopee-mcp/commit/00380511d04fa6940f09948ff2256ffab1299a4a))

# [1.51.0](https://github.com/Wopee-io/wopee-mcp/compare/v1.50.0...v1.51.0) (2026-12-22)


### Features

  **tools:**choose the start URL and cookie answer of an analysis (backlog[#5052](https://github.com/Wopee-io/wopee-mcp/issues/5052))([510550c](https://github.com/Wopee-io/wopee-mcp/commit/510550c528f45154c7af731c13f74856b4b997ee))
wopee_dispatch_analysis could only crawl the project's own URL, so an agent
could not analyze a fresh preview or staging deployment.

- It takes startingUrl and cookiesPreference.
- The skill and the README say to set the test login as variables in
  Commander, so no password goes through the chat, and name the two demo apps
  for users without a public URL.
  **tools:**wait for an analysis to finish (backlog[#5052](https://github.com/Wopee-io/wopee-mcp/issues/5052))([7d56dc6](https://github.com/Wopee-io/wopee-mcp/commit/7d56dc6c583e43cffdaa1cd62522f3b9da146239))
After wopee_dispatch_analysis an agent had to poll
wopee_fetch_analysis_suites by hand, and many stop before the result.

- wopee_wait_for_analysis waits up to 1200 s (200 s over the remote server)
  and returns the result: test cases ready or why not, and the runs Wopee.io
  started by itself.
- It returns early when the crawl waits for a person at a login, a code or a
  CAPTCHA, with the Commander link to it.
- The answer of a dispatch points to it.

# [1.50.0](https://github.com/Wopee-io/wopee-mcp/compare/v1.49.0...v1.50.0) (2026-12-22)


### Features

  **tools:**wait up to 20 minutes for runs, with progress notifications (backlog[#5052](https://github.com/Wopee-io/wopee-mcp/issues/5052))([e4c43ca](https://github.com/Wopee-io/wopee-mcp/commit/e4c43cab719cdd9f001508beee7e7c6b3c08814b))
wopee_wait_for_execution returned after 200 s at most and said nothing while
it waited.

- It can wait up to 1200 s. The remote server still answers within 200 s.
- It sends MCP progress notifications to clients that ask for them.
- The timeout description tells an agent that cannot keep calling to ask for
  a longer wait.

# [1.49.0](https://github.com/Wopee-io/wopee-mcp/compare/v1.48.0...v1.49.0) (2026-12-22)


### Features

  **tools:**visual checks over a remote connection (backlog[#5280](https://github.com/Wopee-io/wopee-mcp/issues/5280))([077b271](https://github.com/Wopee-io/wopee-mcp/commit/077b271fdb9027d32c0aa6085ab445e1253e559f))
The remote server cannot read the agent's files, so starting a visual run
returns a command that uploads screenshots to the run, and a check takes
the upload's index instead of a file path. The local server is unchanged.

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>

# [1.48.0](https://github.com/Wopee-io/wopee-mcp/compare/v1.47.0...v1.48.0) (2026-12-18)


### Features

  **tools:**read a visual run and refuse an unknown runId (backlog[#5280](https://github.com/Wopee-io/wopee-mcp/issues/5280))([d438ad8](https://github.com/Wopee-io/wopee-mcp/commit/d438ad854c9ac95968f643fba6b74bacd52d8e41))
- wopee_start_visual_run looks a runId up in the project before it joins the
  run. A runId the project does not have is an error and opens no run; before,
  the api opened a new run and the answer only carried a note.
- wopee_fetch_visual_run reads a run without closing it: name, branch, status
  and pass rate. Local server only, like the other visual tools.
- An api that cannot read a run by id yet keeps the old start behaviour, and
  the read tool says so.
- The workspace link check is also tested through a folder junction, which
  Windows lets a test create without a privilege.

Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>

# [1.47.0](https://github.com/Wopee-io/wopee-mcp/compare/v1.46.1...v1.47.0) (2026-12-15)


### Features

  **prompts:**test-issue prompt for a ticket from any issue tracker (backlog[#5209](https://github.com/Wopee-io/wopee-mcp/issues/5209))([b23662b](https://github.com/Wopee-io/wopee-mcp/commit/b23662bad533487ef832184c50e6859cd428e9f0))
The server had no prompt that starts from a ticket, so testing one needed
the long pasted procedure from the docs, and a re-test had no rule for
finding the ticket's tests again.

test-issue takes the ticket (URL or key) and an optional baseUrl. It tells
the agent to read the ticket with the tracker's own MCP tools, add it as
one user story named "<KEY> <ticket title>" with one test case per
acceptance criterion ("<KEY> AC1", ...) to the project's analysis, run
them, wait for every verdict, attach the screenshots and post a results
comment, a label and a QA status. A second call finds the user story by
the key and runs its test cases again. baseUrl is only checked against
the project's app URL: runs open the project URL until backlog#5210.

Like run-test, the prompt is not offered on a read-only connection.

## [1.46.1](https://github.com/Wopee-io/wopee-mcp/compare/v1.46.0...v1.46.1) (2026-12-14)


### Bug Fixes

  **tools:**wait for queued runs too in wopee_wait_for_execution (backlog[#5213](https://github.com/Wopee-io/wopee-mcp/issues/5213)) ([#118](https://github.com/Wopee-io/wopee-mcp/issues/118))([0c91d7d](https://github.com/Wopee-io/wopee-mcp/commit/0c91d7d7e063cac8e2aeffe94f750757d5be8b64))

# [1.46.0](https://github.com/Wopee-io/wopee-mcp/compare/v1.45.1...v1.46.0) (2026-12-13)


### Features

  **tools:**run and screenshot links in run results (backlog[#5207](https://github.com/Wopee-io/wopee-mcp/issues/5207)) ([#117](https://github.com/Wopee-io/wopee-mcp/issues/117))([a135f54](https://github.com/Wopee-io/wopee-mcp/commit/a135f54a9d9b41839d4e79755606fb978cfd1062))

## [1.45.1](https://github.com/Wopee-io/wopee-mcp/compare/v1.45.0...v1.45.1) (2026-12-09)


### Bug Fixes

  **config:**say how to connect when the client sends no MCP roots (backlog[#5309](https://github.com/Wopee-io/wopee-mcp/issues/5309)) ([#116](https://github.com/Wopee-io/wopee-mcp/issues/116))([e8ab9f5](https://github.com/Wopee-io/wopee-mcp/commit/e8ab9f533c94a6ed558112d0c8be5cadfee68fb5))

# [1.45.0](https://github.com/Wopee-io/wopee-mcp/compare/v1.44.2...v1.45.0) (2026-12-07)


### Features

  **tools:**name a new analysis with wopee_create_blank_suite (backlog[#5124](https://github.com/Wopee-io/wopee-mcp/issues/5124)) ([#113](https://github.com/Wopee-io/wopee-mcp/issues/113))([66c2e9f](https://github.com/Wopee-io/wopee-mcp/commit/66c2e9f518dbcff928e4c4e9ab9f836b3ad885a8))
wopee_create_blank_suite took no input, so every analysis it created was
"Analysis - A0xx", and a project API key cannot rename one.

It now takes an optional name (up to 100 characters) and sends it to
createBlankAnalysisSuite. An API that does not know the argument yet gets
nothing created and a message that says so; without a name the tool sends
the same mutation as before.

## [1.44.2](https://github.com/Wopee-io/wopee-mcp/compare/v1.44.1...v1.44.2) (2026-12-07)


### Bug Fixes

  **tools:**point a dispatch at wopee_wait_for_execution, not at a poll loop (backlog[#5194](https://github.com/Wopee-io/wopee-mcp/issues/5194)) ([#115](https://github.com/Wopee-io/wopee-mcp/issues/115))([3351df9](https://github.com/Wopee-io/wopee-mcp/commit/3351df95ee8e0989482e26055134bd346d884541))

## [1.44.1](https://github.com/Wopee-io/wopee-mcp/compare/v1.44.0...v1.44.1) (2026-12-07)


### Bug Fixes

  **tools:**say when an analysis' crawl failed and generated nothing (backlog[#5122](https://github.com/Wopee-io/wopee-mcp/issues/5122)) ([#114](https://github.com/Wopee-io/wopee-mcp/issues/114))([d37e5cf](https://github.com/Wopee-io/wopee-mcp/commit/d37e5cff545bd52873f119129c0e2f9b5fc03236))
A crawl that failed left its analysis FINISHED with every section
NOT_STARTED, which wopee_fetch_analysis_suites and wopee_fetch_test_inventory
showed exactly like an analysis still to be generated, so an agent following
the dispatch guidance polled forever.

- The suites query asks for the crawl verdict (agentReportStatus).
- Each analysis whose crawl failed, errored or generated nothing gets a
  crawlOutcome: what happened, the API's reason, and the rerun call with
  mode FULL. Both tools return it; the dispatch text says to stop polling
  when it appears.
- Reads retry without agentReportStatus and reason when the API does not
  know them. wopee_fetch_test_inventory now goes through that retry too: it
  failed outright against an API without reason.

# [1.44.0](https://github.com/Wopee-io/wopee-mcp/compare/v1.43.2...v1.44.0) (2026-12-07)


### Features

  **server:**instructions for chat clients and plain-language tool titles (backlog[#5196](https://github.com/Wopee-io/wopee-mcp/issues/5196)) ([#111](https://github.com/Wopee-io/wopee-mcp/issues/111))([d3598ee](https://github.com/Wopee-io/wopee-mcp/commit/d3598ee9a15c15831d5bd5b3ba6e4fc9beaab9fa))
  **tools:**wait for run results so a chat gets the verdict without a second prompt (backlog[#5194](https://github.com/Wopee-io/wopee-mcp/issues/5194)) ([#112](https://github.com/Wopee-io/wopee-mcp/issues/112))([af600ee](https://github.com/Wopee-io/wopee-mcp/commit/af600eef42191f178db7d0d429ec2f1e2ffc4901))

# [1.44.0](https://github.com/Wopee-io/wopee-mcp/compare/v1.43.2...v1.44.0) (2026-12-07)


### Features

  **server:**instructions for chat clients and plain-language tool titles (backlog[#5196](https://github.com/Wopee-io/wopee-mcp/issues/5196)) ([#111](https://github.com/Wopee-io/wopee-mcp/issues/111))([d3598ee](https://github.com/Wopee-io/wopee-mcp/commit/d3598ee9a15c15831d5bd5b3ba6e4fc9beaab9fa))

## [1.43.2](https://github.com/Wopee-io/wopee-mcp/compare/v1.43.1...v1.43.2) (2026-12-06)


### Bug Fixes

  **readme:**replace the double hyphen in the intro with a colon ([#110](https://github.com/Wopee-io/wopee-mcp/issues/110))([df10564](https://github.com/Wopee-io/wopee-mcp/commit/df105645ffeba0a7976f70fbc010bf657fa7ffdd))

## [1.43.1](https://github.com/Wopee-io/wopee-mcp/compare/v1.43.0...v1.43.1) (2026-12-04)


### Bug Fixes

  **tools:**a new visual check waits for approval, and finish counts it later([391989b](https://github.com/Wopee-io/wopee-mcp/commit/391989b8cde610cf7f8d6b727ff7951185598de1))
A new screenshot is not the baseline: it becomes one only when a person
approves it in Commander, and until then every check of the step stays
new. The check status meaning, the finish description, the README and
the skill said it became the baseline.

Calling wopee_finish_visual_run again does count approvals made in
Commander since; its note said they would not show.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>

# [1.43.0](https://github.com/Wopee-io/wopee-mcp/compare/v1.42.3...v1.43.0) (2026-12-04)


### Features

  **tools:**check screenshots visually from a coding agent([3a38b15](https://github.com/Wopee-io/wopee-mcp/commit/3a38b1566805b32b5a1ca7cac28e9a03f84f1866))
Three tools run a visual check with the integration API the Wopee.io
SDKs use:

- wopee_start_visual_run opens a new run (a unique name per start) or
  joins one by runId;
- wopee_check_visual uploads a PNG from the workspace and returns the
  status, its meaning, the diff, the checkpoint and the Commander link;
- wopee_finish_visual_run closes the run and returns counts by status
  and the run link, and still closes it on an api without the counts.

The PNG is read only inside the client's workspace folders, links
followed, with a signature check and a size cap. The tools read local
files, so the remote server and Commander's Assistant do not offer them.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>

## [1.42.3](https://github.com/Wopee-io/wopee-mcp/compare/v1.42.2...v1.42.3) (2026-12-02)


### Bug Fixes

  **tools:**name the plan in the setup check, describe the hosted connection without an API key([fbe5815](https://github.com/Wopee-io/wopee-mcp/commit/fbe5815668514bbccdd8bee3fff9b5801225fa88))
wopee_setup_check printed the plan id (FREE_TRIAL), which agents read as a
trial; the free plan never expires. It now shows the name Commander shows
(Free, Starter, Basic, Premium, Enterprise). The hosted server describes the
tool by the project its connection works in, without WOPEE_API_KEY.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>

## [1.42.2](https://github.com/Wopee-io/wopee-mcp/compare/v1.42.1...v1.42.2) (2026-12-02)


### Bug Fixes

keep analysis tools working on an API without the section reason([734ba4c](https://github.com/Wopee-io/wopee-mcp/commit/734ba4c6408a5f7a67971282883422923a6c627c))
GraphQL rejects a whole query that names an unknown field, so selecting
`reason` against an API that predates it broke wopee_fetch_analysis_suites,
wopee_setup_check, and the dispatch and blank-suite mutations.

- The mutations no longer select `reason`: a suite they just created or
  dispatched has none yet.
- The analysis-suites read retries once without `reason` when the API
  answers "Cannot query field reason on type GenerationState".

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
return why an analysis section was not generated([b492d6f](https://github.com/Wopee-io/wopee-mcp/commit/b492d6f3080b95fe77770f6c483e11528c6fa0e4))
Select the new GenerationState.reason with every analysis data state, so
wopee_fetch_analysis_suites says why a section ended FAILED or SKIPPED
without being generated.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>

## [1.42.1](https://github.com/Wopee-io/wopee-mcp/compare/v1.42.0...v1.42.1) (2026-12-02)


### Bug Fixes

  **tools:**let an agent read the full report of a dispatched run([e77fee5](https://github.com/Wopee-io/wopee-mcp/commit/e77fee5fad5fbf1a559c1fbe4bd64f5cc8263ff4))
wopee_fetch_recent_executions and wopee_dispatch_agent offered the run's
own suite UUID, which wopee_fetch_executed_test_cases does not accept (it
filters by analysis suite), so following them always returned [].

- recent executions and dispatch name each run's analysis suite
- wopee_fetch_executed_test_cases takes an optional executedTestCaseUuid
  that returns just that run with its full report, and explains an empty
  result instead of returning []
- a run a verdict gate disagreed with names the gate, its evidence and the
  verdict the gates gave, in all three read tools (inventory: verdictGates)

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>

# [1.42.0](https://github.com/Wopee-io/wopee-mcp/compare/v1.41.1...v1.42.0) (2026-12-01)


### Features

  **server:**name and icon for MCP clients, plus a favicon on the remote host ([#103](https://github.com/Wopee-io/wopee-mcp/issues/103))([23c25ca](https://github.com/Wopee-io/wopee-mcp/commit/23c25ca1ecc87c2be992581357b4386c5d760792)), closes[backlog#5255](https://github.com/backlog/issues/5255)

## [1.41.1](https://github.com/Wopee-io/wopee-mcp/compare/v1.41.0...v1.41.1) (2026-12-01)


### Bug Fixes

  **deps:**bump cross-spawn, hono and @hono/node-server past their advisories([43d64e3](https://github.com/Wopee-io/wopee-mcp/commit/43d64e39bfdd5cd04b327715bdcdf5b70f6621bc))
cross-spawn 7.1.2 fixes GHSA-ghv9-86vm-4v8m (critical). npm-shrinkwrap.json
is built from this lockfile on publish, so projects that install wopee-mcp
keep the vulnerable 7.0.6 until a release ships the new pin.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>

# [1.41.0](https://github.com/Wopee-io/wopee-mcp/compare/v1.40.0...v1.41.0) (2026-11-26)


### Features

  **tools:**let wopee_dispatch_agent keep a step-less test case intent-only([58bf074](https://github.com/Wopee-io/wopee-mcp/commit/58bf07468dee89a97e44c580c7048397de57fe05))
A test case without steps that passes through wopee_dispatch_agent always
saved the steps of its run, because the tool had no way to say otherwise.
Each test case now takes an optional stepsGenerationRequested. Only an
explicit false is sent to the api: true would make it re-record the steps
of a test case that already has them.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>

# [1.40.0](https://github.com/Wopee-io/wopee-mcp/compare/v1.39.4...v1.40.0) (2026-11-24)


### Features

  **registry:**list the remote server next to the npm package([9c77be4](https://github.com/Wopee-io/wopee-mcp/commit/9c77be4d902a30cd48e7d62b43f9761abc1b2278))
Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>

## [1.39.4](https://github.com/Wopee-io/wopee-mcp/compare/v1.39.3...v1.39.4) (2026-11-19)


### Bug Fixes

  **server:**offer the chat tools over stdio only inside Commander([05a119c](https://github.com/Wopee-io/wopee-mcp/commit/05a119c15c66d35d763d55dc98a03ea0b8e7dff3))
The api serves the project chat only to a signed-in Commander user, so
with a project API key wopee_send_chat_message and
wopee_read_chat_history always failed with Not Authorised, and the
error sent the user to check a key that was fine. The stdio server now
offers them only when WOPEE_AUTH_TOKEN is set (Commander's Assistant);
the remote server keeps leaving them out.

offersTool decides what each connection gets, and the skill's tool
table uses the same list, so it no longer names the chat tools.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>

## [1.39.3](https://github.com/Wopee-io/wopee-mcp/compare/v1.39.2...v1.39.3) (2026-11-19)


### Bug Fixes

  **tools:**say wopee_generate_artifact waits for the artifact([bfe94ec](https://github.com/Wopee-io/wopee-mcp/commit/bfe94ec82a30e4fc50dea960ba32d0dbd6f470a3))
The description said the call only starts the generation, so agents
polled wopee_fetch_artifact for what the call had already returned. It
now says a call waits up to 5 minutes and returns the artifact, that
async: true queues TEST_CASES and USER_STORIES_WITH_TEST_CASES only,
and what to do after a timeout.

A timed-out generation was reported as a retryable network error, but
the api keeps generating after the call gives up, so a retry started a
second generation on the same suite. It now returns a [TIMEOUT] error
that says to read the result later with wopee_fetch_artifact.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>

## [1.39.2](https://github.com/Wopee-io/wopee-mcp/compare/v1.39.1...v1.39.2) (2026-11-19)


### Bug Fixes

  **tools:**describe the analysis' own account in wopee_fetch_variables([eeeb3a9](https://github.com/Wopee-io/wopee-mcp/commit/eeeb3a9f29a47079c27602696902d6b76fae11c8))
At level ANALYSIS the api now also returns the analysis' own
TESTING_USERNAME, TESTING_PASSWORD, WOPEE_DEVICE and WOPEE_BROWSER from
its settings, each overriding the project variable of the same key.
Say so in the tool description, and that secret values read as "***".

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>

## [1.39.1](https://github.com/Wopee-io/wopee-mcp/compare/v1.39.0...v1.39.1) (2026-11-18)


### Bug Fixes

  **package:**publish the exact dependency versions([98dc694](https://github.com/Wopee-io/wopee-mcp/commit/98dc6949b4ae5e0e0d5a43ebf7a4d391c72af0f1))
Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>

# [1.39.0](https://github.com/Wopee-io/wopee-mcp/compare/v1.38.0...v1.39.0) (2026-11-18)


### Bug Fixes

  **tools:**repair the check for marked project data([8505ef5](https://github.com/Wopee-io/wopee-mcp/commit/8505ef5c36dc157d66259b1d3b9f55b5b0a737ca))
Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>


### Features

  **tools:**label tools and mark stored project data([dcac446](https://github.com/Wopee-io/wopee-mcp/commit/dcac4464916ad8e69da220921544a759671851d2))
Every tool now carries read-only, destructive and open-world hints. A
read-only connection lists only the tools that read, and a write call
on it gets a 403 scope challenge. Stored project data comes back between
random markers, without control characters and with a size limit.

The HTTP endpoint takes one message per request, refuses other origins,
limits concurrent token checks and briefly remembers refused tokens.
Client cancellation reaches the api, failed dispatches are not repeated
unless the api rate limited them, and errors are shorter and flagged.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>

# [1.38.0](https://github.com/Wopee-io/wopee-mcp/compare/v1.37.1...v1.38.0) (2026-11-17)


### Bug Fixes

  **ci:**run the release signature audit with npm 11.19.1([f3ebb50](https://github.com/Wopee-io/wopee-mcp/commit/f3ebb500e3d83d4139de736dffe8ac0a328200d8))
npm 10.9.9, which Node 22 bundles, refuses a package whose attestation
answer carries only keyless SLSA provenance with EMISSINGSIGNATUREKEY
("has attestations but no corresponding public key(s)"), although the
package is fine: mime@4.1.2 stopped the release twice in a row. npm
11.19.1 asks for a registry key only for keyed (publish) attestations
and still verifies every signature and attestation.

Also lists the wopee-mcp-http bin in package-lock.json, which the
previous change added to package.json only.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>


### Features

  **http:**serve the tools over Streamable HTTP as an OAuth resource server([016b59e](https://github.com/Wopee-io/wopee-mcp/commit/016b59e77bd87da4fbc74755af69f86041fc6d8c))
A second bin, wopee-mcp-http, for an instance that runs the server next
to its api. Each POST /mcp gets its own stateless server, authenticated
by the caller's bearer token: an OAuth access token from the api, or a
project API key for headless clients. The token is checked with the
api's setupCheck (a good answer is kept 30 s, keyed by its hash), which
also names its project. Without a valid token the answer is 401 with a
WWW-Authenticate pointing at the RFC 9728 metadata.

Inside a remote request getConfig() answers from that request alone,
never from the server's env, .env files, roots or credentials file. Runs
started remotely are marked MCP: only Commander's own session token
counts as the Assistant. The project chat tools, which need a Commander
session, are not offered remotely. setup_check runs the real check for
remote callers; two tools that read the project unchecked now use
requireProjectUuid().

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>

## [1.37.1](https://github.com/Wopee-io/wopee-mcp/compare/v1.37.0...v1.37.1) (2026-11-17)


### Bug Fixes

  **tools:**wopee_generate_artifact points logins at credential variables([f3484bc](https://github.com/Wopee-io/wopee-mcp/commit/f3484bc0336ecfa613cf86e4568e8f1d5c9c93d0))
The description now says credentials are ${TESTING_USERNAME} /
${TESTING_PASSWORD} project variables, to check with
wopee_fetch_variables and set with wopee_update_variables, and that a
secret never goes into `instructions`, where it would be copied into
the generated artifact.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>

# [1.37.0](https://github.com/Wopee-io/wopee-mcp/compare/v1.36.0...v1.37.0) (2026-11-16)


### Features

wopee_setup_check tool, x-wopee-client, x-wopee-mcp-version and x-wopee-setup-ref headers, dispatch source MCP([1d99b85](https://github.com/Wopee-io/wopee-mcp/commit/1d99b85b3bed625d1c194ab54f8056b9db8ffe37))
wopee_setup_check returns the project, app URL, plan, steps left and Commander link of the API key and names a key from another project or a missing WOPEE_PROJECT_UUID. It falls back to a key and project check when the api has no setupCheck query yet (HTTP 400), and inside Commander (WOPEE_AUTH_TOKEN) it says there is no key setup to check.

Every API key request now carries x-wopee-client (the MCP client from initialize, name/version, or unknown), x-wopee-mcp-version and x-wopee-setup-ref (WOPEE_SETUP_REF from the env, the workspace .env or the credentials file, when set). Header values are reduced to printable ASCII so a client name with an en dash or newline cannot make fetch throw. Runs dispatched without WOPEE_AUTH_TOKEN use dispatch source MCP; inside Commander it stays ASSISTANT.

Co-Authored-By: Šota Giorgadze <giorgadze@inbox.lv>
Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>

# [1.36.0](https://github.com/Wopee-io/wopee-mcp/compare/v1.35.0...v1.36.0) (2026-11-16)


### Bug Fixes

  **docs:**match package names in wopee_search_docs, keep excerpts well-formed, list it as read-only([5f9620f](https://github.com/Wopee-io/wopee-mcp/commit/5f9620f9838e19bbded0d31c7ae2d5d29d3aff37))
- Compound tokens (`@wopee-io/wopee.pw`, `self-healing`) also index their parts, so `wopee.pw` finds the Playwright SDK pages.
- An excerpt cut inside a code block closes the fence, and rules at the edges of a section are dropped, so hits stay separate.
- Parallel calls share one download, an expired copy answers when a refresh fails, and failures return isError.
- Tokens are computed once per docs copy.
- skill-tools treats wopee_search_* as read; SKILL.md and README list 16 tools and that the docs tool needs no project.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>


### Features

  **docs:**wopee_search_docs tool searches docs.wopee.io (llms-full.txt) and returns matching sections with their page URL([2c43568](https://github.com/Wopee-io/wopee-mcp/commit/2c43568f6ce8680ebb2849fccd2affbc10432301))

# [1.35.0](https://github.com/Wopee-io/wopee-mcp/compare/v1.34.1...v1.35.0) (2026-11-13)


### Features

  **config:**read credentials from the workspace .env so MCP configs stay key-free([3eb3da0](https://github.com/Wopee-io/wopee-mcp/commit/3eb3da09d81561bc7b8992626da8a06c9af1e3d2))
Each of WOPEE_API_KEY, WOPEE_PROJECT_UUID and WOPEE_API_URL now comes from the
first place that has it: the process env, WOPEE_ENV_FILE, .env.local then .env
in the client's workspace roots (then the working directory), then
~/.config/wopee/credentials.json keyed by project. Empty values count as unset
and process.env is never changed. Files are re-read per call, so no restart is
needed once .env exists.

Without credentials every tool returns an isError result that says to run
npx -y @wopee-io/init, instead of "WOPEE_PROJECT_UUID is not set".

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>

## [1.34.1](https://github.com/Wopee-io/wopee-mcp/compare/v1.34.0...v1.34.1) (2026-11-11)


### Bug Fixes

  **dispatch:**say a test case without steps runs from its description([4d5e8a2](https://github.com/Wopee-io/wopee-mcp/commit/4d5e8a27c88092d571f3e52510c32867439c28ba))
The dispatch description read as if a test case needed steps to run, so a
caller asked to run new tests generated their steps first, or gave up. A
test case without steps runs as it is, and the run records its steps.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>

# [1.34.0](https://github.com/Wopee-io/wopee-mcp/compare/v1.33.2...v1.34.0) (2026-11-09)


### Bug Fixes

  **docs:**README and npm page with a working client config, Node 20.18+ and all 15 tools([39d04c2](https://github.com/Wopee-io/wopee-mcp/commit/39d04c2e386acc1c8a4076efb02126fb9bcee67c))
- The config example uses "command": "npx" with "args": ["-y", "wopee-mcp"]; the single-string
  "npx wopee-mcp" does not start in clients that spawn without a shell. Adds the `claude mcp add`
  one-liner, the native Windows `cmd /c` note and a link to the per-client docs.
- Node.js 20.18 or newer (undici 7 needs 20.18.1), and package.json declares
  "engines": {"node": ">=20.18.1"} so npx warns on older Node.
- Lists all 15 tools and the 3 prompts, starts with the read-only wopee_fetch_test_inventory and
  describes WOPEE_API_URL as being for dedicated or self-hosted instances.
return the analysis suite ID on dispatch and report usage-limit and auth errors as such([bda973e](https://github.com/Wopee-io/wopee-mcp/commit/bda973e5e1e3f54a2681d5e8dbce66cb4c213a90))
- wopee_dispatch_analysis returns the suite UUID, analysis identifier and status, and tells the
  caller to poll wopee_fetch_analysis_suites every 30-60 s (5-10 minutes). Its description no
  longer promises starting URL, login or cookie inputs it does not have.
- Errors are classified by the api's GraphQL error code as well as the message, also in non-2xx
  bodies: USAGE_LIMIT_EXCEEDED keeps its reset time, 401/403, FORBIDDEN, UNAUTHENTICATED and
  "Not Authorised!" become AUTH_ERROR. Both come back with what to do instead of retrying, in
  wopee_dispatch_agent and in every other tool.
- wopee_dispatch_agent promises a chat notification only inside Commander (WOPEE_AUTH_TOKEN set);
  other clients are told to poll for the verdict.


### Features

  **skill:**add the wopee Agent Skill([6a49348](https://github.com/Wopee-io/wopee-mcp/commit/6a49348ea245754bb4d54c4ea49a490f4d4fd3fd))
skills/wopee/SKILL.md, installable with
`npx skills add Wopee-io/wopee-mcp --skill wopee`, teaches everyday use of the `wopee` MCP
server: inventory first, run a test case after a yes, poll for the verdict, read results, file
failures, start an analysis, change tests safely, usage-limit and auth errors, and that
localhost cannot be reached. When the server is not connected, it sends the agent to
https://wopee.io/agent-setup/prompt.md instead of repeating the setup steps.

The tool and prompt tables are generated from the definitions the server registers
(`npm run skill`); `npm run check:skill` fails in CI when they are stale.

## [1.33.2](https://github.com/Wopee-io/wopee-mcp/compare/v1.33.1...v1.33.2) (2026-11-09)


### Bug Fixes

treat an empty WOPEE_API_URL as unset, send x-api-key and report the package version([4eb3fa5](https://github.com/Wopee-io/wopee-mcp/commit/4eb3fa545b5efaecb0ec50c7f27210ec27fd99b9))
- An empty or blank WOPEE_API_URL (what an unset "${WOPEE_API_URL}" expands to) now falls back
  to https://api.wopee.io instead of failing every call with NETWORK_ERROR. The same applies to
  the other WOPEE_* variables.
- mcp.json (also used by the Cursor plugin) names the server `wopee` and no longer passes
  WOPEE_API_URL.
- The api key goes out as both `api_key` and `x-api-key`, so gateways that drop underscore
  headers still authenticate.
- The server reports the version from package.json instead of 1.0.0.

## [1.33.1](https://github.com/Wopee-io/wopee-mcp/compare/v1.33.0...v1.33.1) (2026-11-09)


### Bug Fixes

  **registry:**require WOPEE_PROJECT_UUID and keep server.json and the Cursor plugin at the package version([1867234](https://github.com/Wopee-io/wopee-mcp/commit/1867234f1d560f36dde14810e5411c4a6a3d9147))
- server.json marks WOPEE_PROJECT_UUID as required; every tool fails without it, so registry
  installs (VS Code MCP gallery and others) now ask for it.
- server.json and .cursor-plugin/plugin.json are at 1.33.0. The npm `version` script copies the
  package version into both, and semantic-release commits them with the release, so the repo
  copies no longer lag behind.
- A unit test checks the versions and the required variables.

# [1.33.0](https://github.com/Wopee-io/wopee-mcp/compare/v1.32.1...v1.33.0) (2026-11-03)


### Features

mark runs started by the agent and analysis tools as Assistant runs([620f044](https://github.com/Wopee-io/wopee-mcp/commit/620f044760f6f601e34ba91f03be6931b5d2d093))
wopee_dispatch_agent and wopee_dispatch_analysis send the header
x-wopee-dispatch-source: ASSISTANT with their dispatch request. The
Wopee api records it on the run, and only such runs get their AI
summary in chat without being asked. Request headers are built in
requestHeaders, where extra headers can never replace the auth.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>

## [1.32.1](https://github.com/Wopee-io/wopee-mcp/compare/v1.32.0...v1.32.1) (2026-10-28)


### Bug Fixes

  **deps:**move to zod 4 and the current MCP SDK([7b18e6e](https://github.com/Wopee-io/wopee-mcp/commit/7b18e6efde232c97eb8ac4a17010da46bdf6daf9))
zod 3 carries GHSA-mrhx-c7xc-m3w5, which has no fixed zod 3 release.

- zod ^4.6.7 and @modelcontextprotocol/sdk ^1.32.2, which converts zod 4
  tool schemas with zod's own toJSONSchema
- zod 4 dropped the `description` param: every schema is described with
  .describe() at the end of its chain, so .optional()/.nullable()/
  .default() keep it; z.nativeEnum -> z.enum
- issue paths can be symbols in zod 4: the parse-error text Strings them
- in-range lockfile fixes for nine other runtime advisories (express,
  hono, undici and their deps)

tools/list advertises the same 15 tools with the same descriptions and
types; objects no longer carry additionalProperties: false, which is
how the SDK converts zod 4 input schemas (extra keys are still stripped).

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>

# [1.32.0](https://github.com/Wopee-io/wopee-mcp/compare/v1.31.0...v1.32.0) (2026-10-26)


### Features

  **generate:**take mode, scope, instructions and async; test cases default to UPDATE([1eb0553](https://github.com/Wopee-io/wopee-mcp/commit/1eb0553aa644497309b904403829d22b9ea72f46))
wopee_generate_artifact only took a type and a suite, and sent no mode. The
api read the missing mode as CREATE, which replaces every test case in the
suite and deletes their steps, run history and code.

- mode (TEST_CASES only): UPDATE by default, CREATE only when asked for. It is
  always sent, so an api that still defaults to CREATE never gets one by
  accident.
- selectedUserStories / selectedTestCases scope the run; empty means all.
- instructions are passed as the change request.
- async returns once the api has queued the run, for the two generations the
  api can queue; the artifact is read later with wopee_fetch_artifact.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>

# [1.31.0](https://github.com/Wopee-io/wopee-mcp/compare/v1.30.2...v1.31.0) (2026-10-14)


### Features

  **github-issue:**attach a failed run's evidence to the filed issue([9d1a4b1](https://github.com/Wopee-io/wopee-mcp/commit/9d1a4b1c95dfc1e1afc889fa3e5f2269d28647a8))
wopee_create_github_issue takes an optional executedTestCaseUuid. With it,
Wopee.io adds the failing step, expected vs actual, the failing step's
screenshot and a link to the run in Commander below the body. The result
lists the labels applied and anything left out, such as a screenshot the
GitHub App could not upload. body is now optional.

wopee_fetch_recent_executions prints each run's executedTestCaseUuid so an
agent has the handle to pass.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>

## [1.30.2](https://github.com/Wopee-io/wopee-mcp/compare/v1.30.1...v1.30.2) (2026-09-23)


### Bug Fixes

  **inventory:**never report NOT_RUN when execution history could not be read([1b02767](https://github.com/Wopee-io/wopee-mcp/commit/1b02767b9d64f57d3eece62cf810fb1e9c7c3ce0))
wopee_fetch_test_inventory turned a rejected fetchExecutedTestCases into an
empty history, so every authored test case came back NOT_RUN. When the
credential was not allowed to read executions (Not Authorised!), the tool
answered "nothing has run" for scenarios that had already executed.

An analysis with no runs returns [], never an error, so a rejection is now
carried through: regular test cases get status UNKNOWN and the analysis
carries executionHistoryError. A missing USER_STORIES artifact still degrades
to an empty list as before. The error text comes from a new shared
_describeError, which _parseError now uses too.

Each test case also gains verdictGateDisagreed (a PASSED run a verdict gate
disagreed with) and executedTestCaseUuid (the latest run, the same uuid
wopee_dispatch_agent returns) so a polling agent can match its dispatch. The
execution queries select integrityFlagged, verdictIntegrity and finishedAt.

Co-Authored-By: Claude Opus 5.5 (1M context) <noreply@anthropic.com>

## [1.30.1](https://github.com/Wopee-io/wopee-mcp/compare/v1.30.0...v1.30.1) (2026-09-11)


### Bug Fixes

  **executions:**report a run's verdict before its execution status([82d1991](https://github.com/Wopee-io/wopee-mcp/commit/82d19914386e78a8679d03e16bc5000decb2713c)), closes[autonomous-testing/backlog#4453](https://github.com/autonomous-testing/backlog/issues/4453)
wopee_fetch_recent_executions showed the execution status for every run that
was not FINISHED. A run whose agent threw before a verdict is FAILED
underneath but INCOMPLETE on top, so the tool told the model the app had failed
for what was an infrastructure error, and hid the report that named it.

The status is now the report status when there is one, else the execution
status; any report is shown, and the description names INCOMPLETE.

# [1.30.0](https://github.com/Wopee-io/wopee-mcp/compare/v1.29.1...v1.30.0) (2026-08-20)


### Features

  **dispatch:**report the run handles a caller needs to track its dispatch([7fe216f](https://github.com/Wopee-io/wopee-mcp/commit/7fe216f42b2a59340d628db9c86b1ede0293df9e))
backlog#4382. The dispatch result told a caller its suite and analysis uuids
but not which row or which GitHub Actions run belonged to it, so orchestrators
guessed from a gh run list poll and raced each other under parallel dispatch.

Print each row's executedTestCaseUuid and its runName, which the api now
stores verbatim and makes unique per dispatch. formatDispatchSuccess moves to
its own type-only module so node --test can load it without the enums in
shared/types.ts.

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>

## [1.29.1](https://github.com/Wopee-io/wopee-mcp/compare/v1.29.0...v1.29.1) (2026-08-19)


### Bug Fixes

  **artifact:**compact tests.json before it reaches the model([005a298](https://github.com/Wopee-io/wopee-mcp/commit/005a298012f98d2acfbfae089c5a364eb4281d80)), closes[autonomous-testing/backlog#4252](https://github.com/autonomous-testing/backlog/issues/4252)[api#904](https://github.com/api/issues/904)[autonomous-testing/backlog#4252](https://github.com/autonomous-testing/backlog/issues/4252)
The api now commits the USER_STORIES artifact pretty-printed so a
test-case edit is reviewable as a GitHub PR diff

# [1.29.0](https://github.com/Wopee-io/wopee-mcp/compare/v1.28.0...v1.29.0) (2026-07-21)


### Features

add wopee_fetch_test_inventory tool for chat test counts and statuses([20514a1](https://github.com/Wopee-io/wopee-mcp/commit/20514a102da9ebc9ca99eaada4403793570234c7)), closes[autonomous-testing/backlog#4290](https://github.com/autonomous-testing/backlog/issues/4290)[autonomous-testing/backlog#4125](https://github.com/autonomous-testing/backlog/issues/4125)
Composes fetchAnalysisSuites + fetchArtifact(USER_STORIES) +
fetchExecutedTestCases and left-joins each authored test case to its latest
execution (never-run => NOT_RUN), with regular vs reusable (R001) counts.
Pure join logic lives in logic.ts and is unit-tested via node:test. Gives the
chat a deterministic answer for "how many tests", "list scenarios", and
"executed + not-run in one list".

# [1.28.0](https://github.com/Wopee-io/wopee-mcp/compare/v1.27.0...v1.28.0) (2026-07-13)


### Features

add wopee_fetch_variables tool([341a98e](https://github.com/Wopee-io/wopee-mcp/commit/341a98e05f49217b1f2bef0a9b8a2735eda24a0b))
New MCP tool to read run-time variables (additionalVariables) at either
level via the new api-key read paths:

- level: PROJECT reads project-level variables using WOPEE_PROJECT_UUID.
- level: ANALYSIS reads a suite's variables (requires suiteUuid).

Adds the VariableLevel enum, the FetchProjectVariables / FetchSuiteVariables
GraphQL queries, and registers the tool. Returns the raw JSON string array
(or [] when unset).

Part of epic #4148. Closes #4151.

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>
add wopee_update_variables tool([6ffce68](https://github.com/Wopee-io/wopee-mcp/commit/6ffce6844fecbcdff42401a9bb337c5c1dd86b40))
New MCP tool to upsert run-time variables (additionalVariables) at either
level via the new api-key write paths:

- level: PROJECT writes project-level variables using WOPEE_PROJECT_UUID.
- level: ANALYSIS writes a suite's variables (requires suiteUuid).

Merge semantics are enforced server-side: keys in variables[] are added or
overwritten, existing keys are preserved. Lifts AdditionalVariableSchema into
shared/schemas.ts (reused by wopee_dispatch_analysis), adds the
UpdateProjectVariables / UpdateSuiteVariables mutations, and registers the tool.

Part of epic #4148. Closes #4152.

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>

# [1.27.0](https://github.com/Wopee-io/wopee-mcp/compare/v1.26.2...v1.27.0) (2026-06-11)


### Features

add tool to fetch recent test executions([5910e8a](https://github.com/Wopee-io/wopee-mcp/commit/5910e8a4c82bbd9eee8a40d01b66d2d0f10b8d69))

## [1.26.2](https://github.com/Wopee-io/wopee-mcp/compare/v1.26.1...v1.26.2) (2026-05-06)


### Bug Fixes

  **gql:**GenerateUserStoriesWithTestCases selects correct field name([1b828d7](https://github.com/Wopee-io/wopee-mcp/commit/1b828d724539fe26f8424ca84025b91a82b18292)), closes[autonomous-testing/backlog#3987](https://github.com/autonomous-testing/backlog/issues/3987)
The mutation operation name is GenerateUserStoriesWithTestCases but the
field selected was generateUserStories — which doesn't exist on the API
(api/src/typeDefs/userStories.js:7 only exposes generateUserStoriesWithTestCases).
Any call to wopee_generate_artifact with type: USER_STORIES_WITH_TEST_CASES
fails with GRAPHQL_VALIDATION_FAILED.

Sibling Generate* mutations in the same file (App, GeneralUserStories,
TestCases, TestCaseSteps, ReusableTestCases, ReusableTestCaseSteps) were
verified — operation name and field name match in every other case.
Isolated copy-paste error.

## [1.26.1](https://github.com/Wopee-io/wopee-mcp/compare/v1.26.0...v1.26.1) (2026-05-06)


### Bug Fixes

  **wopee_update_artifact:**drop false "artifact must exist" prerequisite([a47f4e9](https://github.com/Wopee-io/wopee-mcp/commit/a47f4e9ae5b3960043fa6a4f58eb0130782b2af6)), closes[autonomous-testing/backlog#3986](https://github.com/autonomous-testing/backlog/issues/3986)
The tool description claimed the target artifact had to be pre-generated via
wopee_generate_artifact, which forced callers to insert a wasteful
generateArtifact call before any "bring-your-own-content" upload.

The server-side updateArtifact resolver in wopee-repos/api has no existence
check — it routes by ArtifactType to S3 or GitHub storage and writes content
directly. Artifacts are blob storage, not Neo4j nodes, so there is no
existence relationship to enforce. The resolver is already a
create-or-overwrite. The MCP description was simply wrong.

Reword the description to:
- frame the tool as create-or-overwrite for caller-supplied content;
- explicitly state it works on freshly-created blank suites;
- clarify the split with wopee_generate_artifact (AI-authored vs caller-supplied);
- replace "missing artifact" failure mode with "storage misconfiguration".

# [1.26.0](https://github.com/Wopee-io/wopee-mcp/compare/v1.25.0...v1.26.0) (2026-04-23)


### Features

implement run test workflow with prompts and handler([33528d5](https://github.com/Wopee-io/wopee-mcp/commit/33528d5b33275ab367fd2ff3aa1ec50e8761fe94))

# [1.25.0](https://github.com/Wopee-io/wopee-mcp/compare/v1.24.1...v1.25.0) (2026-04-17)


### Features

add customizable timeout option for request client([f600906](https://github.com/Wopee-io/wopee-mcp/commit/f600906ed2dea841d9de7b50dc3373d5cacb22af))

## [1.24.1](https://github.com/Wopee-io/wopee-mcp/compare/v1.24.0...v1.24.1) (2026-04-15)


### Bug Fixes

handle failure case for sending chat messages([fd2bd9f](https://github.com/Wopee-io/wopee-mcp/commit/fd2bd9fa3f285145265261af47971d9f2ab55bcc))

# [1.24.0](https://github.com/Wopee-io/wopee-mcp/compare/v1.23.2...v1.24.0) (2026-04-15)


### Features

implement chat tools and GitHub issue creation functionality([a4ad90c](https://github.com/Wopee-io/wopee-mcp/commit/a4ad90c78b661f6a48d36676acad4aa79d3913e7))

## [1.23.2](https://github.com/Wopee-io/wopee-mcp/compare/v1.23.1...v1.23.2) (2026-04-06)


### Bug Fixes

improve tool and parameter descriptions for Glama TDQS score([b3f477c](https://github.com/Wopee-io/wopee-mcp/commit/b3f477cda6a845c248eecd5a9447b3729678f14d))
Address all 6 TDQS dimensions across all 8 tools:
- Behavior: side effects, idempotency, destructive vs read-only
- Purpose: specific use cases, not generic CRUD
- Usage Guidelines: when to use, when NOT to use, prerequisites
- Completeness: error scenarios, edge cases, empty results
- Parameters: artifact types listed, cross-references to related tools
- Conciseness: structured as what → when → side effects → returns

## [1.23.1](https://github.com/Wopee-io/wopee-mcp/compare/v1.23.0...v1.23.1) (2026-04-04)


### Bug Fixes

improve tool descriptions for better Glama TDQS score([e9f7115](https://github.com/Wopee-io/wopee-mcp/commit/e9f71154e203a1f790c25e1cf0559460a73e7d1a))
Each tool now includes: purpose clarity, usage guidelines,
behavioral transparency, parameter semantics, and workflow context.
Fixes typo 'Woopee' in wopee_fetch_analysis_suites.

# [1.23.0](https://github.com/Wopee-io/wopee-mcp/compare/v1.22.0...v1.23.0) (2026-04-03)


### Features

update README with test results fetching, examples([59b6ed0](https://github.com/Wopee-io/wopee-mcp/commit/59b6ed02580310b4f11719933f317e51e5625331))

# [1.22.0](https://github.com/Wopee-io/wopee-mcp/compare/v1.21.0...v1.22.0) (2026-04-03)


### Features

implement tool to fetch executed test cases and integrate with prompts([e20a544](https://github.com/Wopee-io/wopee-mcp/commit/e20a544220417770f1e76f115c634ca72dc35aa8))

# [1.21.0](https://github.com/Wopee-io/wopee-mcp/compare/v1.20.0...v1.21.0) (2026-04-03)


### Features

enhance error messages for better clarity and agent efficiency([e9827e0](https://github.com/Wopee-io/wopee-mcp/commit/e9827e0eb99cc3165e2c5ac722a1c2eab29b0f33))

# [1.20.0](https://github.com/Wopee-io/wopee-mcp/compare/v1.19.0...v1.20.0) (2026-04-01)


### Features

enable re-triggering of existing analysis in dispatch analysis input([b276c89](https://github.com/Wopee-io/wopee-mcp/commit/b276c8993b4dc9609378882d5fc71e6ed86781aa))

# [1.19.0](https://github.com/Wopee-io/wopee-mcp/compare/v1.18.2...v1.19.0) (2026-03-30)


### Features

add Cursor Directory plugin config([532c168](https://github.com/Wopee-io/wopee-mcp/commit/532c168b1b6c4a2a59483d9020cbe6f9b06d3d52))
Adds mcp.json and .cursor-plugin/plugin.json for Open Plugins
compatibility, enabling submission to Cursor Directory marketplace.

## [1.18.2](https://github.com/Wopee-io/wopee-mcp/compare/v1.18.1...v1.18.2) (2026-03-30)


### Bug Fixes

use ubuntu-latest runner for npm publish workflow([f82218d](https://github.com/Wopee-io/wopee-mcp/commit/f82218dad97dfba20dec3b6b8bf279685aabda25))
The `builder` self-hosted runner is unavailable, causing the publish
workflow to hang indefinitely. Switch to `ubuntu-latest` to match
ci_cd.yml. Also bump Node from 20 to 22 for consistency.

## [1.18.1](https://github.com/Wopee-io/wopee-mcp/compare/v1.18.0...v1.18.1) (2026-03-30)


### Bug Fixes

update MCP registry namespace to match new GitHub org([e7d565a](https://github.com/Wopee-io/wopee-mcp/commit/e7d565a493878c3670e4a723603392888cb69572))
The repo moved from autonomous-testing/wopee-mcp to Wopee-io/wopee-mcp
but server.json and package.json still referenced the old org. This broke
the Official MCP Registry listing and blocks all downstream auto-sync
(PulseMCP, VS Code, Cursor, Claude.ai).

# [1.18.0](https://github.com/autonomous-testing/wopee-mcp/compare/v1.17.0...v1.18.0) (2026-03-27)


### Features

prepare for open source([18fba30](https://github.com/autonomous-testing/wopee-mcp/commit/18fba302da43a13fce63c78782a2daf42ad06c1a))

# [1.17.0](https://github.com/autonomous-testing/wopee-mcp/compare/v1.16.0...v1.17.0) (2026-03-19)


### Features

auto-publish to MCP Registry after NPM publish([616cb79](https://github.com/autonomous-testing/wopee-mcp/commit/616cb7934375a8ea767f94155a27cc2e05351af3))
Add workflow that automatically syncs server.json version from
package.json and publishes to MCP Registry via GitHub OIDC after
the Publish to NPM workflow completes successfully.

Also fix server.json: bump version 1.14.0 → 1.16.0, shorten
description to fit 100-char registry limit.

# [1.16.0](https://github.com/autonomous-testing/wopee-mcp/compare/v1.15.0...v1.16.0) (2026-03-18)


### Features

add mcpName and server.json for Official MCP Registry listing([57b6ec9](https://github.com/autonomous-testing/wopee-mcp/commit/57b6ec996717b76ba7c909a1b7839fde15ef202d))
Add mcpName field to package.json and corrected server.json metadata
to enable publishing to the Official MCP Registry.

# [1.15.0](https://github.com/autonomous-testing/wopee-mcp/compare/v1.14.0...v1.15.0) (2026-03-18)


### Features

enable additional variables in dispatch analysis([e9eed2f](https://github.com/autonomous-testing/wopee-mcp/commit/e9eed2ff4f44df21042463d82f51556c9d06829d))

# [1.14.0](https://github.com/autonomous-testing/wopee-mcp/compare/v1.13.0...v1.14.0) (2026-02-24)


### Features

update wopee_dispatch_analysis tool with additional instructions prop([c002f89](https://github.com/autonomous-testing/wopee-mcp/commit/c002f89baef55504f377925d95a02a868d11565c))

# [1.13.0](https://github.com/autonomous-testing/wopee-mcp/compare/v1.12.0...v1.13.0) (2026-02-09)


### Features

update README with TLS and certificate troubleshooting guidance([194d058](https://github.com/autonomous-testing/wopee-mcp/commit/194d0581a4c9db8aca5fe4cd2623e89587e777aa))

# [1.12.0](https://github.com/autonomous-testing/wopee-mcp/compare/v1.11.1...v1.12.0) (2026-02-03)


### Features

add a tool to create a blank analysis suite([9573c76](https://github.com/autonomous-testing/wopee-mcp/commit/9573c76adb54cac9366197c64c5e3c7fc1cd1bc8))
- Update README to include instructions for creating a blank analysis suite

## [1.11.1](https://github.com/autonomous-testing/wopee-mcp/compare/v1.11.0...v1.11.1) (2026-01-19)


### Bug Fixes

update tool name inside fetch_project_summary prompt([dccf769](https://github.com/autonomous-testing/wopee-mcp/commit/dccf7692ef876236849017a972ff26ec69730c44))
- wopee_fetch_file -> wopee_fetch_artifact

# [1.11.0](https://github.com/autonomous-testing/wopee-mcp/compare/v1.10.0...v1.11.0) (2026-01-08)


### Features

update DispatchAgent mutation response([2e1ce0a](https://github.com/autonomous-testing/wopee-mcp/commit/2e1ce0a0010eb0b612fbd16db671f22fe5d5d5a7))
- sync with changes on API:
  - return ExecutedTestCase array for DispatchAgent mutation

# [1.10.0](https://github.com/autonomous-testing/wopee-mcp/compare/v1.9.0...v1.10.0) (2026-01-07)


### Features

add corporate proxy support([277e1f5](https://github.com/autonomous-testing/wopee-mcp/commit/277e1f50deb5e08113975565683a0c8b57ee1709))
- Add `HTTPS_PROXY` environment variable to manage proxy settings
- Update README with proxy configuration instructions.

# [1.9.0](https://github.com/autonomous-testing/wopee-mcp/compare/v1.8.1...v1.9.0) (2025-12-26)


### Features

update tools with updated endpoint signature([3d5c3ab](https://github.com/autonomous-testing/wopee-mcp/commit/3d5c3ab7b1c61268bb596851d6a37de0fd66b0c8))
- fetch file -> fetch artifact
- update file -> update artifact
- endpoints using unified interface for S3/REPOSITORY storage types
- update schemas, handlers, factories
- update README

## [1.8.1](https://github.com/autonomous-testing/wopee-mcp/compare/v1.8.0...v1.8.1) (2025-12-19)


### Bug Fixes

remove leftover logs([e166353](https://github.com/autonomous-testing/wopee-mcp/commit/e1663537f6703e5125d40d7e85d2077c55098f8d))

# [1.8.0](https://github.com/autonomous-testing/wopee-mcp/compare/v1.7.1...v1.8.0) (2025-12-19)


### Features

enable fetch/update for playwright code([e059e06](https://github.com/autonomous-testing/wopee-mcp/commit/e059e06f464338b4662dc07a68a0322601029b44))
- temporary workaround inside 'fetch file' with identifier
- add optional params to update file endpoint to support pw code

## [1.7.1](https://github.com/autonomous-testing/wopee-mcp/compare/v1.7.0...v1.7.1) (2025-12-18)


### Bug Fixes

correct return value for 'testCaseSteps'([303c6b2](https://github.com/autonomous-testing/wopee-mcp/commit/303c6b2a7f426a9cb6333b7c1805573e18921aca))

# [1.7.0](https://github.com/autonomous-testing/wopee-mcp/compare/v1.6.1...v1.7.0) (2025-12-11)


### Features

sync with changes on API([6d2cfad](https://github.com/autonomous-testing/wopee-mcp/commit/6d2cfad53227781a655f0ae108895fed4b766a11))
- add new endpoints
- update existing endpoints

## [1.6.1](https://github.com/autonomous-testing/wopee-mcp/compare/v1.6.0...v1.6.1) (2025-11-20)


### Bug Fixes

add shebang to the entry file([f71780b](https://github.com/autonomous-testing/wopee-mcp/commit/f71780b689250c0615859559236d262b0c23bbe2))

# [1.6.0](https://github.com/autonomous-testing/wopee-mcp/compare/v1.5.1...v1.6.0) (2025-11-14)


### Features

implement 'fetch-project-summary' prompt([248e7cb](https://github.com/autonomous-testing/wopee-mcp/commit/248e7cb04f7f4d836dc4ec17b1ad27026a97048d))

## [1.5.1](https://github.com/autonomous-testing/wopee-mcp/compare/v1.5.0...v1.5.1) (2025-11-12)


### Bug Fixes

update README to sync with updated tools and usage([eb2729c](https://github.com/autonomous-testing/wopee-mcp/commit/eb2729c3b0073f0588585a59e3b60ddd7bdac536))

# [1.5.0](https://github.com/autonomous-testing/wopee-mcp/compare/v1.4.0...v1.5.0) (2025-11-12)


### Bug Fixes

add 'test-build' job to ci/cd to catch ts compilation errors([696a317](https://github.com/autonomous-testing/wopee-mcp/commit/696a317bbb9260cd1a32eb5b46dcd78bff557dbb))
run 'release' only on push to 'main'([f5641a9](https://github.com/autonomous-testing/wopee-mcp/commit/f5641a94530e5784860e085160f3f4ce7007938d))
- run 'test-build' on both pull and push
temporarily switch back to ubuntu-latest for ci/cd([925f3b6](https://github.com/autonomous-testing/wopee-mcp/commit/925f3b6adca478180223dc0dfad820e941c570be))


### Features

combine fetch and generate files tools into unified tools([3f587a6](https://github.com/autonomous-testing/wopee-mcp/commit/3f587a6fb8cd9ba999dee34a1dbfd457f019d88f))

# [1.4.0](https://github.com/autonomous-testing/wopee-mcp/compare/v1.3.0...v1.4.0) (2025-11-12)


### Features

implement wopee_update_file tool([7387d8e](https://github.com/autonomous-testing/wopee-mcp/commit/7387d8e2876978dbfe555dd3d8f1e1328a22351c))
- add descriptions for handler parameters
- update README to include usage of the 'wopee_update_file' tool

# [1.3.0](https://github.com/autonomous-testing/wopee-mcp/compare/v1.2.2...v1.3.0) (2025-11-11)


### Features

add an updated README file([2a9f0af](https://github.com/autonomous-testing/wopee-mcp/commit/2a9f0afc7e3c26417cce3ae107034a1320b0f388))

## [1.2.2](https://github.com/autonomous-testing/wopee-mcp/compare/v1.2.1...v1.2.2) (2025-11-11)


### Bug Fixes

mitigate typo in release config file name([8402b90](https://github.com/autonomous-testing/wopee-mcp/commit/8402b9043ec1cf51e8f36ac1eb13dc63198de635))
