import { wopeeFetchArtifact } from "./wopee_fetch_artifact/index.js";
import { wopeeUpdateArtifact } from "./wopee_update_artifact/index.js";
import { wopeeGenerateArtifact } from "./wopee_generate_artifact/index.js";
import { wopeeDispatchAgent } from "./wopee_dispatch_agent/index.js";
import { wopeeDispatchAnalysis } from "./wopee_dispatch_analysis/index.js";
import { wopeeCreateBlankSuite } from "./wopee_create_blank_suite/index.js";
import { wopeeFetchAnalysisSuites } from "./wopee_fetch_analysis_suites/index.js";
import { wopeeFetchExecutedTestCases } from "./wopee_fetch_executed_test_cases/index.js";
import { wopeeFetchRecentExecutions } from "./wopee_fetch_recent_executions/index.js";
import { wopeeFetchTestInventory } from "./wopee_fetch_test_inventory/index.js";
import { wopeeWaitForExecution } from "./wopee_wait_for_execution/index.js";
import { wopeeWaitForAnalysis } from "./wopee_wait_for_analysis/index.js";
import { wopeeSendChatMessage } from "./wopee_send_chat_message/index.js";
import { wopeeReadChatHistory } from "./wopee_read_chat_history/index.js";
import { wopeeCreateGithubIssue } from "./wopee_create_github_issue/index.js";
import { wopeeFetchVariables } from "./wopee_fetch_variables/index.js";
import { wopeeUpdateVariables } from "./wopee_update_variables/index.js";
import { wopeeSearchDocs } from "./wopee_search_docs/index.js";
import { wopeeSetupCheck } from "./wopee_setup_check/index.js";
import { wopeeStartVisualRun } from "./wopee_start_visual_run/index.js";
import { wopeeCheckVisual } from "./wopee_check_visual/index.js";
import { wopeeFetchVisualRun } from "./wopee_fetch_visual_run/index.js";
import { wopeeFinishVisualRun } from "./wopee_finish_visual_run/index.js";

export const TOOLS = [
  wopeeCreateBlankSuite,
  wopeeFetchAnalysisSuites,
  wopeeFetchExecutedTestCases,
  wopeeFetchRecentExecutions,
  wopeeFetchTestInventory,
  wopeeWaitForExecution,
  wopeeWaitForAnalysis,
  wopeeFetchVariables,
  wopeeUpdateVariables,
  wopeeSetupCheck,

  wopeeDispatchAnalysis,
  wopeeDispatchAgent,

  wopeeFetchArtifact,
  wopeeUpdateArtifact,
  wopeeGenerateArtifact,

  wopeeSendChatMessage,
  wopeeReadChatHistory,
  wopeeCreateGithubIssue,

  wopeeSearchDocs,

  wopeeStartVisualRun,
  wopeeCheckVisual,
  wopeeFetchVisualRun,
  wopeeFinishVisualRun,
];
