<img alt="Wopee.io MCP" src="assets/brand/wopee-mcp-readme-on-yellow.svg" width="300">

# Wopee.io MCP Server

AI-powered autonomous testing for your apps: connect Claude, Cursor, or any MCP-compatible AI agent to [Wopee.io](https://wopee.io) and generate test cases, user stories, and run autonomous tests in seconds.

> **[Documentation](https://docs.wopee.io/guides/wopee-mcp/)** | **[Landing Page](https://wopee.io/mcp/)** | **[Dashboard](https://cmd.wopee.io)**

## Requirements

- **Node.js 20.18 or newer** (Node.js 22 recommended). The server runs with `npx`; there is nothing else to install.
- A **Wopee.io project** with an **API key**. In [Commander](https://cmd.wopee.io), open the project and go to **More** › **Settings** › **API Keys**; the same screen shows the project UUID. See [API keys](https://docs.wopee.io/guides/api-keys/).

## Setup

Per-client guides (Claude Code, Cursor, VS Code, Codex and more): [docs.wopee.io/guides/wopee-mcp](https://docs.wopee.io/guides/wopee-mcp/).

`npx -y @wopee-io/init` sets all of this up in a repo: it writes a git-ignored `.env` and the entries below for each agent you pick.

### 1. Put the credentials in the repo's `.env`

```
WOPEE_API_KEY=your-api-key
WOPEE_PROJECT_UUID=your-project-uuid
```

Make sure git ignores the file (`git check-ignore .env`). The server reads `.env.local` and `.env` from the client's workspace folder (or the folder it starts in), so no MCP config needs the key and every config below is safe to commit.

### 2. Add the server, without a key

| Client | File | Entry |
| --- | --- | --- |
| Claude Code | `.mcp.json` | `{ "mcpServers": { "wopee": { "command": "npx", "args": ["-y", "wopee-mcp"] } } }` |
| Cursor | `.cursor/mcp.json` | `{ "mcpServers": { "wopee": { "command": "npx", "args": ["-y", "wopee-mcp"] } } }` |
| GitHub Copilot (VS Code) | `.mcp.json` | `{ "mcpServers": { "wopee": { "type": "stdio", "command": "npx", "args": ["-y", "wopee-mcp"], "env": { "WOPEE_API_KEY": "${WOPEE_API_KEY:-}", "WOPEE_PROJECT_UUID": "${WOPEE_PROJECT_UUID:-}" }, "tools": ["*"] } } }` |
| OpenCode | `opencode.json` | `{ "mcp": { "wopee": { "type": "local", "command": ["npx", "-y", "wopee-mcp"], "enabled": true } } }` |

Codex reads project config only in trusted projects, so add the server to `~/.codex/config.toml`:

```toml
[mcp_servers.wopee]
command = "npx"
args = ["-y", "wopee-mcp"]
```

- Keep `command` and `args` as separate fields. Clients start the server without a shell, so `"command": "npx wopee-mcp"` in one string does not work everywhere.
- On native Windows (not WSL), Claude Code needs `cmd /c` in front of `npx`: `"command": "cmd", "args": ["/c", "npx", "-y", "wopee-mcp"]`.
- Values in the MCP process environment still win, so existing configs with `env` blocks or `${VAR}` references keep working.
- GitHub Copilot in VS Code reads the workspace `.mcp.json` (the same file as Claude Code) and `~/.copilot/mcp-config.json`, both with `mcpServers`. Copilot reports no workspace folders (MCP roots), so the server finds the repo's `.env` only when it starts in the repo folder. The `${WOPEE_API_KEY:-}` and `${WOPEE_PROJECT_UUID:-}` references above avoid that: set both variables in your shell profile (`setx` on Windows), then quit and restart VS Code. Keep the `:-`: Copilot passes an unset `${WOPEE_API_KEY}` through as literal text. The server ignores such an unexpanded value and falls back to `.env` and the credentials file, and `:-` makes the fallback explicit. The key never goes in the file. `.vscode/mcp.json` with `servers` is the format of VS Code's older **Local** sessions, removed by February 2027; Copilot chats get those entries only forwarded, without `envFile`. Setup and migration: [GitHub Copilot guide](https://docs.wopee.io/guides/wopee-mcp/github-copilot/).

### Where the server looks

Each value comes from the first place that has it; an empty value counts as unset:

1. The MCP process environment.
2. The file named by `WOPEE_ENV_FILE` (relative paths are read from the workspace folder).
3. `.env.local`, then `.env`, in each workspace folder the client reports (MCP roots), then in the folder the server starts in. A client that reports no roots (GitHub Copilot) gets only the folder the server starts in.
4. `~/.config/wopee/credentials.json` (or under `XDG_CONFIG_HOME`): `{ "default": "<project-uuid>", "projects": { "<project-uuid>": { "apiKey": "…", "apiUrl": "…" } } }`.

The files are read on every call, so a tool works as soon as `.env` is in place, with no restart. Without credentials, tools return an error that names the folders the server read `.env` from and tells the agent to run `npx -y @wopee-io/init`; without MCP roots it also names the shell-environment and credentials-file fixes. The server never prints the key.

### Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `WOPEE_API_KEY` | yes | Project API key from **More** › **Settings** › **API Keys** |
| `WOPEE_PROJECT_UUID` | yes | The project the server works with. Every tool uses it |
| `WOPEE_API_URL` | no | Only for a dedicated or self-hosted Wopee.io instance; copy it from the **API Keys** screen. Defaults to `https://api.wopee.io`; omit it otherwise |
| `WOPEE_ENV_FILE` | no | Path to an env file to read before the workspace `.env.local` and `.env` |
| `HTTPS_PROXY`, `HTTP_PROXY` | no | Corporate proxy, see below |
| `NODE_EXTRA_CA_CERTS` | no | PEM file with your company's root certificate, see below |

### Verify the connection

Your client should list the `wopee` server with **21 tools** starting with `wopee_` (`/mcp` in Claude Code). Then ask:

```
How many tests do I have in Wopee.io, and which ones have never run?
```

The agent calls the read-only `wopee_fetch_test_inventory`. A new project returns zero tests; continue with an analysis (`wopee_dispatch_analysis`).

## Tools

All tools except `wopee_search_docs` work in the project set by `WOPEE_PROJECT_UUID`. **Write** tools change data in your project; let your agent ask before it calls them.

| Tool | What it does | Access | Timing |
| --- | --- | --- | --- |
| `wopee_fetch_test_inventory` | Counts tests per analysis with the latest status of each, including never-run ones (`NOT_RUN`) | read | seconds |
| `wopee_fetch_analysis_suites` | Lists analysis suites with their UUIDs, identifiers (`A001`) and status | read | seconds |
| `wopee_create_blank_suite` | Creates an empty analysis suite for tests you write or generate yourself | write | seconds |
| `wopee_dispatch_analysis` | Creates a suite and starts the crawl that explores the app and generates tests. Optional [start URL and cookie choice](#analyze-your-app-from-the-agent), instructions, variables, rerun of an existing analysis | write | **async**, minutes |
| `wopee_dispatch_agent` | Starts the testing agent on chosen test cases of an analysis. Returns run handles, not results | write | **async**, minutes |
| `wopee_fetch_recent_executions` | The 20 newest runs in the project with verdict or status, a short report and the [run and screenshot links](#run-and-screenshot-links) | read | seconds |
| `wopee_fetch_executed_test_cases` | Full results of the runs of one analysis, with the agent's report and the [run and screenshot links](#run-and-screenshot-links) | read | seconds |
| `wopee_wait_for_execution` | Waits for runs to finish and returns their verdicts, or "still running" after `timeoutSeconds` (default 50, max 1200, over the remote server 200) so the agent calls it again. Lets a chat get the verdict without a second prompt. The finished answer carries the [run and screenshot links](#run-and-screenshot-links) | read | up to `timeoutSeconds` |
| `wopee_wait_for_analysis` | Waits for an analysis to finish and returns its result, or "still running" after `timeoutSeconds` (default 50, max 1200, over the remote server 200). Also returns when the crawl waits for a person at a login or CAPTCHA | read | up to `timeoutSeconds` |
| `wopee_fetch_artifact` | Reads `APP_CONTEXT`, `GENERAL_USER_STORIES`, `USER_STORIES`, `PLAYWRIGHT_CODE` or `PROJECT_CONTEXT` | read | seconds |
| `wopee_update_artifact` | Replaces one of those artifacts with content from the agent (whole file, not a patch) | write | seconds |
| `wopee_generate_artifact` | Generates app context, user stories, test cases or steps with Wopee.io's AI | write | up to 5 min; `async: true` for large `TEST_CASES` |
| `wopee_setup_check` | Checks the connection: project, app URL, plan, steps left and Commander link; names a wrong key or missing UUID | read | seconds |
| `wopee_fetch_variables` | Reads run-time variables at project or analysis level | read | seconds |
| `wopee_update_variables` | Adds or overwrites run-time variables (merge, no delete) | write | seconds |
| `wopee_create_github_issue` | Files a GitHub issue in the project's connected repository, with run evidence when given a run UUID | write | seconds |
| `wopee_send_chat_message` | Posts to the project chat. Offered only inside the Commander Assistant, never with a project API key or over the remote server | write | seconds |
| `wopee_read_chat_history` | Reads the project chat. Offered only inside the Commander Assistant, never with a project API key or over the remote server | read | seconds |
| `wopee_search_docs` | Searches the Wopee.io docs (docs.wopee.io) and returns the best matching sections with their page URL. Needs no API key or project; cached for an hour | read | seconds |
| `wopee_start_visual_run` | Opens a new visual run on a branch (default `master`) and returns its `runId`, or joins an existing run; a `runId` the project does not have is an error. Over the remote server it also returns how to [upload screenshots](#over-the-remote-server) | write | seconds |
| `wopee_check_visual` | Compares a PNG with its baseline: status, diff percentage, checkpoint and Commander link. The local server reads the PNG from the workspace; over the remote server the agent [uploads it first](#over-the-remote-server) | write | seconds, up to 3 min |
| `wopee_fetch_visual_run` | Reads a visual run without closing it: name, branch, status and pass rate | read | seconds |
| `wopee_finish_visual_run` | Closes the run and returns its steps and scenarios counted by status, with the run's Commander link | write | seconds |

`wopee_generate_artifact` types: `APP_CONTEXT`, `GENERAL_USER_STORIES`, `USER_STORIES_WITH_TEST_CASES`, `TEST_CASES`, `TEST_CASE_STEPS`, `REUSABLE_TEST_CASES`, `REUSABLE_TEST_CASE_STEPS`. Generate in that order. `USER_STORIES_WITH_TEST_CASES` rebuilds every user story and test case of the suite, and `TEST_CASES` with `mode: CREATE` replaces test cases with their run history; use them on an existing suite only when you mean it.

Parameters and examples for each tool: [Tools reference](https://docs.wopee.io/guides/wopee-mcp/#tools-reference).

### Run and screenshot links

The three results tools add links to each run, so a result can be shown outside Commander: on a ticket, in a pull request or in a chat.

| Field | What it is | Who can open it |
| --- | --- | --- |
| `runUrl` | The run in Commander, opened on the failing step when one is known | A member of the project, signed in to Commander |
| `failingStep` | The step the run failed on (`name`, `source`). Only on a run that did not pass | Not a link |
| `screenshotUrl` | A JPEG of the failing step, or of the last screen the run reached (a passed run, or a failing step with no screenshot) | Anyone with the link, with no login, until `screenshotExpiresAt` |

- A screenshot link answers for 1 hour by default and then returns 404. Call the tool again for a fresh one.
- It is a direct file URL with no redirect, so a tracker that copies the file when attaching by URL (Notion, ClickUp) can fetch it. For the others, download the picture and upload the file to the ticket (Jira, Linear, Azure Boards).
- Do not paste the bare screenshot link into a comment as the evidence: it stops working after the hour. `runUrl` is the link that lasts.
- A screenshot can show data of the app under test. Post the link only where the run's result belongs.
- A link shows one run's screenshot and cannot be changed to show another.
- An instance can shorten the lifetime or turn the screenshot links off (`RUN_EVIDENCE_LINK_TTL_HOURS` on its api); `runUrl` stays.
- A call returns links for at most 20 runs: the newest finished ones. Pass `executedTestCaseUuid` to `wopee_fetch_executed_test_cases` for one run's.
- Against an api that does not have the links yet, the tools answer as before, without them.

## Prompts

Four MCP prompts. In Claude Code they appear as slash commands, for example `/mcp__wopee__run-test`.

| Prompt | What the agent does |
| --- | --- |
| `fetch-project-summary` | Lists your suites, user stories and test cases as two tables |
| `fetch-test-results` | Lists the latest results per suite, with a section for failed reports |
| `run-test` | Finds the test case that matches your request, asks "Run this test? (yes/no)", starts it and fetches the result. If nothing matches, offers a full analysis or a quick single test |
| `test-issue` | Tests a ticket from your issue tracker and posts the verdict back on it: one test case per acceptance criterion, then a results comment, the screenshots, a label and a QA status |

### `test-issue`

```text
/mcp__wopee__test-issue DEMO-42 https://staging.example.com
```

| Argument | Required | What it is |
| --- | --- | --- |
| `issue` | yes | The ticket to test: its URL or its key, for example `DEMO-42` |
| `baseUrl` | no | Where the app is deployed. The agent checks it against the project's app URL and stops if they differ. Runs open the project's app URL |

- **It needs the tracker's MCP server too.** The prompt names no tracker tool: the agent reads and updates the ticket with whichever tracker tools it has (Jira, Linear, GitHub Issues and others), and tests with the `wopee_*` tools.
- **The ticket key is in every name.** The ticket becomes one user story named `<KEY> <ticket title>` in the project's analysis, with test cases `<KEY> AC1`, `<KEY> AC2` and so on. The other user stories stay.
- **A second call is a re-run.** The agent finds the user story whose name starts with the key and runs its test cases again; when the ticket's criteria or test data changed, it brings the test cases in line first. It adds a new comment and swaps the label.
- **The result on the ticket:** a comment with the count and one row per criterion, the screenshots as `<KEY>-run-<first 8 characters of the run UUID>.jpg`, the label `wopee-passed` or `wopee-failed`, and the status "QA passed" or "QA failed" where the ticket's workflow has it. A run that did not finish or that a verdict gate flagged does not count as passed. The agent does not close the ticket.
- **Not on a read-only connection**, like `run-test`: the prompt starts runs.
- **A client that ignores MCP prompts** (GitHub Copilot cloud agent) takes the same steps as a pasted prompt.

The whole recipe, with the pasted prompt: [Issue trackers](https://docs.wopee.io/guides/wopee-mcp/issue-trackers/).

## Typical workflow

1. **See what you have:** `wopee_fetch_test_inventory` (read-only), then `wopee_fetch_analysis_suites` for suite UUIDs and analysis identifiers.
2. **No tests yet?** `wopee_dispatch_analysis` crawls the app from the project's starting URL and generates user stories and test cases. `wopee_wait_for_analysis` waits for it (several minutes) and says whether test cases are ready, or why the crawl failed and how to rerun it. A client without a short tool-call limit, such as Claude Code, can wait for the whole analysis in one call (`timeoutSeconds: 900`). Or create a blank suite with `wopee_create_blank_suite` and fill it with `wopee_update_artifact` / `wopee_generate_artifact`.
3. **Run tests:** `wopee_dispatch_agent` with the analysis suite UUID, analysis identifier and test cases. It returns at once with run handles, not the verdict.
4. **Read the verdict:** `wopee_wait_for_execution` with the run handles waits until the runs finish and returns the verdicts; call it again while it answers "still running". Clients that cannot wait poll `wopee_fetch_recent_executions` or `wopee_fetch_executed_test_cases` every 30-60 s instead.
5. **Report failures:** `wopee_create_github_issue` with the failed run's `executedTestCaseUuid` files it with the failing step, screenshot and a link to the run.

### Analyze your app from the agent

Name the app in your request:

> Analyze https://staging.example.com with Wopee.io and decline the cookies.

- **Inputs:** `startingUrl` (default: the app URL of the project) and `cookiesPreference` (`ACCEPT_ALL`, `DECLINE_ALL`, `IGNORE`).
- **Login:** set `TESTING_USERNAME` and `TESTING_PASSWORD` of a test account in Commander (More › Settings › Environment Variables). The password then stays out of the chat.
- **Free plan:** your first analysis uses no steps, once per account. Later analyses and test runs do.
- **No public URL yet?** Try a demo app: `https://dronjo.wopee.io` or `https://www.saucedemo.com`. A demo analysis uses the free first one too.

### Visual checks

The visual tools compare screenshots your agent already has, for example from Playwright, with their baselines in Commander, through the same API the Wopee.io SDKs use. Ask for example:

> Take screenshots of the checkout pages with Playwright and check them visually with Wopee.io.

The agent calls `wopee_start_visual_run`, then `wopee_check_visual` for each screenshot, then `wopee_finish_visual_run`. `new` means there is no baseline yet, and `unresolved` means the screenshot differs from it; neither is a pass or a fail. Both wait for someone to approve or reject them in Commander: an approved `new` screenshot becomes the baseline, and the next check compares with it. Calling `wopee_finish_visual_run` again later counts those decisions. To see whether a run is still open, or its pass rate, without closing it, the agent calls `wopee_fetch_visual_run`. Screenshots taken on your machine rarely match baselines taken in CI, so keep local and CI baselines apart (for example on their own branch).

#### Over the remote server

The remote server cannot read your files, so the agent uploads each screenshot straight to the Wopee.io api, and needs a shell with `curl` for it:

1. `wopee_start_visual_run` returns an `upload.command`, one credential for the whole run and `expiresAt`, one hour ahead.
2. The agent runs the command for each PNG with an index it picks, for example `<url>/1.png`. The page's HTML can go to the same index as `1.html`.
3. `wopee_check_visual` takes that `index` instead of a file path.

After `expiresAt` an upload is refused and the agent starts a new run. Uploaded files are temporary; results already in Commander stay. The connection needs **Read and write** access, and its user must be an admin of the project.

### Good to know

- **Your app must be reachable from Wopee.io.** Tests run in the cloud, so `localhost` does not work; use a public or staging URL.
- **Usage counts.** Runs started through MCP count toward the plan of the user who created the API key. When the limit is reached, calls return `[USAGE_LIMIT_EXCEEDED]` with the time the limit resets.
- **10 seconds between dispatches** per project; the server retries automatically after a rate-limit answer.
- [Commander](https://cmd.wopee.io) shows the generated tests and every run visually.

## Running it as a remote (HTTP) server

`wopee-mcp-http` serves the same tools over [Streamable HTTP](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports#streamable-http) for a Wopee.io instance that runs it next to its api. It is an OAuth resource server: clients add it by its URL alone, and the instance's api signs them in (`/oauth/*`). Nothing about a caller comes from the server's own environment or files; every request carries the caller's token, and the api checks it.

```bash
MCP_RESOURCE_URL=https://mcp.example.com/mcp WOPEE_AUTHORIZATION_SERVER=https://api.example.com WOPEE_API_URL=http://api:4000 PORT=8080 npx -y -p wopee-mcp wopee-mcp-http
```

| Variable | What it is |
| --- | --- |
| `MCP_RESOURCE_URL` | The public URL of the MCP endpoint. Tokens are issued for exactly this URL. |
| `WOPEE_AUTHORIZATION_SERVER` | The api's public URL, its OAuth issuer. |
| `WOPEE_API_URL` | Where the server sends its api requests; defaults to `WOPEE_AUTHORIZATION_SERVER`. |
| `PORT` | Defaults to `8080`. |

- `POST /mcp` (the path of `MCP_RESOURCE_URL`): stateless JSON responses. Without a valid `Authorization: Bearer` it answers `401` with a `WWW-Authenticate` that points at `/.well-known/oauth-protected-resource/mcp` (RFC 9728).
- Headless clients (`claude -p`, the Agent SDK, CI) can send a project API key as the bearer token instead of signing in.
- `wopee_update_variables` and `wopee_dispatch_analysis` refuse variables whose name marks a secret (such as `TESTING_PASSWORD`, `API_KEY` or `LOGIN_OTP`) and URLs that carry a password, so they never pass through the chat client. The answer links to the place in Commander where a project admin sets them; `wopee_setup_check` returns the link too. The local server accepts them.
- A read-only connection lists only the tools that read. Calling a tool that writes answers `403` with `error="insufficient_scope"`.
- One JSON-RPC message per request. Requests with an `Origin` other than the server's own are refused.
- `GET /healthz` for the container's health check.

## Corporate proxy

Behind a corporate proxy or VPN, set the standard proxy variables in the server's `env`:

```json
"env": {
  "WOPEE_API_KEY": "your-api-key",
  "WOPEE_PROJECT_UUID": "your-project-uuid",
  "HTTPS_PROXY": "http://your-proxy-server:8080"
}
```

`HTTPS_PROXY` (or `https_proxy`) is checked first, then `HTTP_PROXY` (or `http_proxy`). Your VS Code `http.proxy` setting or your IT department has the value, for example `http://proxy.company.com:8080` or `http://username:password@proxy.company.com:8080`.

## TLS and certificates

Errors such as `UNABLE_TO_VERIFY_LEAF_SIGNATURE` or `self-signed certificate in certificate chain` mean Node does not trust a certificate on the way: usually a corporate proxy that inspects TLS, or a self-hosted instance with an internal CA. Point Node at your company's root certificate:

```json
"env": {
  "WOPEE_API_KEY": "your-api-key",
  "WOPEE_PROJECT_UUID": "your-project-uuid",
  "NODE_EXTRA_CA_CERTS": "/path/to/company-root-ca.pem"
}
```

Do not switch TLS verification off. More fixes: [Troubleshooting](https://docs.wopee.io/guides/wopee-mcp/troubleshooting/).
