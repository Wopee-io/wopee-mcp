// What a client shows its model about this server before any tool is called (the `instructions`
// of the initialize result). Chat clients such as claude.ai and ChatGPT rely on it most: their
// users are testers, not developers, and runs take minutes, which a chat does not wait for on
// its own (backlog#5196, backlog#5194).

export function serverInstructions({
  readOnly = false,
}: { readOnly?: boolean } = {}): string {
  const lines = [
    "Wopee.io tests web apps with AI agents that use a real browser. A project holds analyses. An analysis explores the app and writes user stories and test cases. A run executes test cases and returns a verdict with evidence: the steps taken, screenshots, video and a Playwright trace.",
    "",
    "- Start with wopee_setup_check. It names the project and the plan, and says what this connection may do.",
    "- For questions about how Wopee.io works, use wopee_search_docs.",
  ];
  if (readOnly) {
    lines.push(
      "- This connection is read-only. It reads projects, tests and results, but cannot start runs or analyses or change tests. Starting runs needs a connection with read and write access.",
      "- To report on runs, use wopee_fetch_recent_executions and wopee_fetch_executed_test_cases. To wait for runs or an analysis someone else started, use wopee_wait_for_execution or wopee_wait_for_analysis.",
    );
  } else {
    lines.push(
      '- Runs take a few minutes. wopee_dispatch_agent only starts them and returns tracking info, not a result. Then call wopee_wait_for_execution with the analysisSuiteUuid and executedTestCaseUuids it printed. It returns the verdicts, or "still running" before your tool-call limit: call it again with the same input until every run has finished, and report each verdict with its evidence in the same conversation, without waiting for the user to ask. Never report a result before the run has one.',
      "- An analysis (wopee_dispatch_analysis) takes longer than a run, 5-10 minutes or more. Then call wopee_wait_for_analysis with its suite UUID, again while it answers \"still running\", and report what it returns.",
      "- Start runs and analyses only when the user asks for them.",
    );
  }
  return lines.join("\n");
}
