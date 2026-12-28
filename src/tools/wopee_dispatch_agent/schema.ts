import { z } from "zod";

const SelectedTestCasesSchema = z.object({
  testCaseId: z
    .string()
    .min(1, "Test case ID is required")
    .describe(
      "ID of the test case belonging to the user story to dispatch the agent for (ex. TC001)",
    ),
  userStoryId: z
    .string()
    .min(1, "User story ID is required")
    .describe("ID of the user story that the test case belongs to (ex. US001)"),
  stepsGenerationRequested: z
    .boolean()
    .optional()
    .describe(
      "Whether a PASSED run of a step-less test case saves the steps the agent took (default: true). Set false to keep the test case intent-only. A test case that already has steps is never changed.",
    ),
});

const ExecutionModeSchema = z.enum(["ADAPTIVE", "HYBRID", "STRICT"]);

export const WopeeDispatchAgentInputSchema = z.object({
  suiteUuid: z
    .string()
    .min(1, "Suite UUID is required")
    .describe("UUID of the suite to dispatch the agent for"),
  analysisIdentifier: z
    .string()
    .min(1, "Analysis identifier is required")
    .describe("Analysis identifier of the suite to dispatch the agent for"),
  testCases: z
    .array(SelectedTestCasesSchema)
    .describe("Chosen test cases to dispatch the agent for"),
  executionMode: ExecutionModeSchema.optional().describe(
    "How the saved steps are performed. ADAPTIVE: the AI agent performs them and adapts to changes in the app. STRICT: they run exactly as written with no AI model, much faster; a test case that needs AI (such as a visual check, or a step without a locator) is refused before its first step: its verdict is NOT_RUN, and its report says why and which mode can run it. A test case without steps runs with the AI agent, which records them; with stepsGenerationRequested: false it is refused too. HYBRID: as STRICT, and AI does only what a step does not have saved, such as a visual check; a test case that cannot run this way (no steps, a custom step) runs with the AI agent instead. Omit it to use the project's Run Mode, unless the user asks for a mode; after a NOT_RUN, ask the user before running the test case in another mode.",
  ),
});

export const DispatchAgentInputSchema = z.object({
  projectUuid: z.string().min(1, "Project UUID is required"),
  suiteUuid: z.string().min(1, "Suite UUID is required"),
  analysisIdentifier: z.string().min(1, "Analysis identifier is required"),
  testCases: z.array(SelectedTestCasesSchema),
  executionMode: ExecutionModeSchema.optional(),
});

export type DispatchAgentInput = z.infer<typeof DispatchAgentInputSchema>;
export type WopeeDispatchAgentInput = z.infer<
  typeof WopeeDispatchAgentInputSchema
>;
