import { z } from "zod";

import { PromptName } from "../shared/types.js";

const MAX_ARGUMENT_LENGTH = 500;

/** A prompt argument as one line of text: it is typed by the user and lands inside instructions. */
function oneLine(value: string | undefined): string {
  return (value ?? "").replace(/\s+/g, " ").trim().slice(0, MAX_ARGUMENT_LENGTH);
}

/**
 * The "test a ticket" procedure, the same for every issue tracker. It follows the published
 * recipe (https://docs.wopee.io/guides/wopee-mcp/issue-trackers/): one user story per ticket in
 * the project's analysis, one test case per acceptance criterion, the ticket key in every name.
 */
export function testIssueText(args: { issue: string; baseUrl?: string }): string {
  const issue = oneLine(args.issue);
  const baseUrl = oneLine(args.baseUrl);
  const app = baseUrl
    ? `The app is deployed at ${baseUrl}.`
    : "No app URL was given, so the app is the one the ticket is about.";
  const urlCheck = baseUrl
    ? `If the project's app URL is not ${baseUrl} (another host or another environment), stop and ask the user: runs open the project's app URL and these tools cannot change it.`
    : "If the project's app URL is not the app the ticket is about, stop and ask the user: runs open the project's app URL and these tools cannot change it.";

  return `Test ticket ${issue} with Wopee.io and post the result on the ticket. ${app}

You need two sets of tools: the MCP tools of the issue tracker that holds the ticket (Jira, Linear, GitHub Issues, Azure Boards or another one), to read and update the ticket, and the 'wopee_*' tools, to write and run the tests. Use whichever tracker tools you have under the names your tool list shows. If you have no tool that can read this ticket, stop and tell the user to connect the tracker's MCP server.

<KEY> below is the ticket's key as the tracker shows it, for example DEMO-42. If the tracker numbers its tickets per repository or project (GitHub, GitLab), use <repository>-<number>, for example shop-128.

Step 1: Read the ticket.
Read it with the tracker's tools. Take the title, the acceptance criteria and any test data (codes, accounts, values) from it. If it has no acceptance criteria, stop and tell the user: there is nothing to verify against.

Step 2: Check the Wopee.io project.
Call 'wopee_setup_check'. ${urlCheck} If the check shows no app URL at all, ask the user before you run anything.

Step 3: Find the ticket's tests, or write them.
Call 'wopee_fetch_analysis_suites' and read the user stories of the project's analyses with 'wopee_fetch_artifact' (type 'USER_STORIES'). Work in the analysis that already has a user story whose name starts with "<KEY> " (the key, then a space, so that DEMO-4 does not match DEMO-40). If none has one, use the project's only analysis; if there are several, ask the user which one. If the project has no analysis, create one with 'wopee_create_blank_suite'.
- The "<KEY> " user story is already there: this is a re-run. If more than one story matches, stop and tell the user. Compare its test cases with the ticket as it is now. When every current acceptance criterion and its test data still have their test case, and the story has no test case for a criterion the ticket no longer has, reuse them and save nothing. When the ticket has changed, bring the story in line with it: one test case per current criterion and none for a criterion the ticket no longer has, a changed description for a changed criterion, and no saved 'steps' on a test case you changed, so that the run follows the new description and not the old steps.
- Otherwise add the ticket as ONE user story named "<KEY> <ticket title>", with one test case per acceptance criterion named "<KEY> AC1", "<KEY> AC2" and so on. In each test case description give the objective (quote the criterion), the preconditions, the steps and the expected result, with the exact values from the ticket. Write what the ticket asks for, not what the app does today.
Save with 'wopee_update_artifact' (type 'USER_STORIES'). It replaces the whole artifact, so read the artifact again just before you save and send the complete content: every other user story exactly as that last read has it, plus the ticket's story. Keep the JSON structure and the field names of what you read (a userStories array; each story has a userStoryId, a userStoryName, a userStoryCategory and its testCases; each test case has a testCaseId, a name, a description and whatever else the existing ones carry, such as steps) and give the new story a short userStoryCategory (the feature area) and the next free ids; test case ids count on across the whole artifact, and an empty analysis starts at US001 and TC001. If a read says the output was cut, or returns no userStories array for an analysis you did not create just now, stop and tell the user: never save over an analysis you could not read in full. Do not generate the tests with 'wopee_generate_artifact' and do not start an analysis.

Step 4: Run and wait.
Call 'wopee_dispatch_agent' with the suiteUuid, the analysisIdentifier and every test case of the ticket's user story (userStoryId and testCaseId), and no other test case. If the plan allows one test case per dispatch, dispatch them one by one and keep every UUID. It only starts the runs. Then call 'wopee_wait_for_execution' with suiteUuid set to the analysisSuiteUuid it printed and with the executedTestCaseUuids it printed, and call it again with the same input while it answers "still running". You are done waiting when every dispatched run is in the answer with a verdict (agentReportStatus). Take the verdicts and the flags from that final answer, not from a "still running" one, which does not show the flags. If a dispatched run is missing from the answer, it may not be visible yet: keep calling the wait, and look the run up with 'wopee_fetch_executed_test_cases', for up to 5 minutes before you decide anything. A run that is still missing after that, or that finished without a verdict, has no result: report it as "no verdict", never as passed. Never report a verdict before the run has one. For a run that did not pass, 'wopee_fetch_executed_test_cases' has the full report with the failing step.

Step 5: Attach the screenshots.
A finished run comes with a screenshotUrl that works for 1 hour, when the answer carries one (at most 20 runs per call; 'wopee_fetch_executed_test_cases' has the others). Download each picture at once and attach the file to the ticket, named <KEY>-run-<first 8 characters of the run's UUID>.jpg. If a picture cannot be attached, say so in the comment and keep the run link: a missing screenshot does not hide the verdict.

Step 6: Post the result.
Before you write, look up which statuses the ticket can move to, so that the comment can say what happens to the status. Then add ONE NEW comment to the ticket. Do not edit an older comment: every round gets its own. The comment has:
- a first line with the count, for example "Wopee.io: 2 of 3 acceptance criteria passed"
- the URL it was tested on: the project's app URL
- a table with one row per acceptance criterion: the criterion, the verdict (for a flagged run: its verdict and "flagged, not counted as a pass"), and one sentence on what the agent saw (for a failed run: the failing step and what was expected)
- a link to each run in Commander (its runUrl) and the names of the files that were attached
Never paste a screenshotUrl into the comment: it stops working after an hour.

Step 7: Set the label and the status.
- Every acceptance criterion has a run whose agentReportStatus is PASSED, and none of those runs has integrityFlagged true: label 'wopee-passed', status "QA passed".
- Anything else: label 'wopee-failed', status "QA failed".
Remove the other of the two labels and keep every other label of the ticket: if the tracker's tool replaces the label list, read the current labels first and send the whole list. If the ticket cannot move to that status in its workflow, leave the status as it is; the comment says so.

Rules:
- A run that ended INCOMPLETE or NOT_RUN, or one a verdict gate flagged (integrityFlagged), is not a pass, in the count, in the table, in the label and in the status. Report it as it is.
- NOT_RUN means Strict mode refused the test case because it needs AI. Give the reason from its report as the row's sentence, and ask the user before you run it in the mode the report names.
- Do not close the ticket and never move it to Done. "QA passed" is as far as this goes.
- File no separate bug unless the user asks.
- Screenshots can show data of the app under test. Attach them only to this ticket.
- If a tool call fails, say what failed in one sentence and propose the next step. Do not retry silently.`;
}

export const testIssue = {
  name: PromptName.TEST_ISSUE,
  config: {
    title: "Test an issue from your tracker",
    description:
      "Test a ticket from an issue tracker (Jira, Linear, GitHub Issues and others) and post the verdict back on it. Reads the ticket through the tracker's own MCP server, runs one test case per acceptance criterion and adds a results comment, the screenshots, a label and a QA status.",
    argsSchema: {
      issue: z
        .string()
        .trim()
        .min(1, "The ticket is required")
        .describe("The ticket to test: its URL or its key (ex. DEMO-42)"),
      baseUrl: z
        .string()
        .optional()
        .describe(
          "Where the app is deployed (ex. https://staging.example.com). Checked against the project's app URL; runs open the project's app URL",
        ),
    },
  },
  handler: (args: { issue: string; baseUrl?: string }) => ({
    messages: [
      {
        role: "user",
        content: {
          type: "text",
          text: testIssueText(args),
        },
      },
    ],
  }),
};
