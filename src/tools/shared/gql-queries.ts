export const FetchArtifact = `
  query FetchArtifact($input: FetchArtifactInput!) {
    fetchArtifact(input: $input) {
      content
      blobSha
      commitSha
      commitDate
    }
  }
`;

export const UpdateArtifact = `
  mutation Mutation($input: UpdateArtifactInput!) {
    updateArtifact(input: $input)
  }
`;

export const FetchProjectVariables = `
  query FetchProjectVariables($projectUuid: ID!) {
    fetchProjectVariables(projectUuid: $projectUuid)
  }
`;

export const FetchSuiteVariables = `
  query FetchSuiteVariables($suiteUuid: ID!) {
    fetchSuiteVariables(suiteUuid: $suiteUuid)
  }
`;

export const UpdateProjectVariables = `
  mutation UpdateProjectVariables($input: UpdateProjectVariablesInput!) {
    updateProjectVariables(input: $input)
  }
`;

export const UpdateSuiteVariables = `
  mutation UpdateSuiteVariables($suiteUuid: ID!, $additionalVariables: String!) {
    updateSuiteVariables(suiteUuid: $suiteUuid, additionalVariables: $additionalVariables)
  }
`;

export const DispatchAgent = `
  mutation DispatchAgent(
    $input: TestCasesInput!
  ) {
    dispatchAgent(input: $input) {
      uuid
      projectUuid
      suiteUuid
      analysisSuiteUuid
      analysisIdentifier
      userStoryId
      testCaseId
      runName
      executionStatus
      agentReport
      agentReportStatus
      codeReport
      codeReportStatus
      createdAt
      updatedAt
    }
  }
`;

export const DispatchAnalysis = `
  mutation DispatchAnalysis($input: DispatchAnalysisInput!) {
    dispatchAnalysis(input: $input) {
      uuid
      name
      createdAt
      updatedAt
      suiteType
      analysisIdentifier
      suiteRunningStatus
      generatedAnalysisDataState {
        suiteUuid
        appContext {
          status
          isGenerated
          reason
        }
        generalUserStories {
          status
          isGenerated
          reason
        }
        userStories {
          status
          isGenerated
          reason
        }
        testCases {
          status
          isGenerated
          reason
        }
        reusableTestCases {
          status
          isGenerated
          reason
        }
        testCaseSteps
      }
    }
  }
`;

export const FetchAnalysisSuites = `
  query FetchAnalysisSuites($projectUuid: ID!) {
    fetchAnalysisSuites(projectUuid: $projectUuid) {
      uuid
      name
      suiteType
      executionStatus
      analysisIdentifier
      suiteRunningStatus
      createdAt
      updatedAt
      generatedAnalysisDataState {
        uuid
        suiteUuid
        appContext {
          uuid
          isGenerated
          reason
          status
        }
        generalUserStories {
          uuid
          isGenerated
          reason
          status
        }
        userStories {
          uuid
          isGenerated
          reason
          status
        }
        testCases {
          uuid
          isGenerated
          reason
          status
        }
        reusableTestCases {
          uuid
          isGenerated
          reason
          status
        }
        testCaseSteps
      }
    }
  }
`;

export const GenerateAppContext = `
  mutation GenerateAppContext(
    $input: GenerateAIDataInput!
  ) {
    generateAppContext(input: $input)
  }
`;

export const GenerateGeneralUserStories = `
  mutation GenerateGeneralUserStories(
    $input: GenerateAIDataInput!
  ) {
    generateGeneralUserStories(input: $input)
  }
`;

export const GenerateUserStoriesWithTestCases = `
  mutation GenerateUserStoriesWithTestCases($input: GenerateAIDataInput!) {
    generateUserStoriesWithTestCases(input: $input)
  }
`;

export const GenerateTestCases = `
 mutation GenerateTestCases($input: GenerateAIDataInput!) {
    generateTestCases(input: $input)
  }
`;

export const GenerateTestCaseSteps = `
 mutation GenerateTestCaseSteps($input: GenerateAIDataInput!) {
    generateTestCaseSteps(input: $input)
  }
`;

export const GenerateReusableTestCases = `
  mutation GenerateReusableTestCases($input: GenerateAIDataInput!) {
    generateReusableTestCases(input: $input)
  }
`;

export const GenerateReusableTestCaseSteps = `
  mutation GenerateReusableTestCaseSteps($input: GenerateAIDataInput!) {
    generateReusableTestCaseSteps(input: $input)
  }
`;

export const FetchExecutedTestCases = `
  query FetchExecutedTestCases($input: FetchExecutedTestCasesInput!) {
    fetchExecutedTestCases(input: $input) {
      userStoryId
      executedTestCases {
        uuid
        suiteUuid
        analysisSuiteUuid
        analysisIdentifier
        userStoryId
        testCaseId
        executionStatus
        agentReport
        agentReportStatus
        codeReport
        codeReportStatus
        verdictIntegrity
        integrityFlagged
        finishedAt
        createdAt
        updatedAt
      }
    }
  }
`;

export const CreateBlankAnalysisSuite = `
  mutation CreateBlankAnalysisSuite($projectUuid: ID!) {
    createBlankAnalysisSuite(projectUuid: $projectUuid) {
      uuid
      name
      suiteType
      executionStatus
      createdAt
      updatedAt
      analysisIdentifier
      suiteRunningStatus
      generatedAnalysisDataState {
        suiteUuid
        appContext {
          isGenerated
          reason
          status
        }
        generalUserStories {
          isGenerated
          reason
          status
        }
        userStories {
          isGenerated
          reason
          status
        }
        testCases {
          isGenerated
          reason
          status
        }
        reusableTestCases {
          isGenerated
          reason
          status
        }
        testCaseSteps
      }
    }
  }
`;

// Chat tools
export const SendChatMessage = `
  mutation SendChatMessage($input: SendChatMessageInput!) {
    sendChatMessage(input: $input) {
      uuid
      content
      contentType
      authorType
      createdAt
    }
  }
`;

export const FetchChatMessages = `
  query FetchChatMessages($roomUuid: ID!, $limit: Int) {
    fetchChatMessages(roomUuid: $roomUuid, limit: $limit) {
      uuid
      authorType
      authorName
      content
      contentType
      sourcePlatform
      createdAt
    }
  }
`;

export const FetchChatRoom = `
  query FetchChatRoom($projectUuid: ID!) {
    fetchChatRoom(projectUuid: $projectUuid) {
      uuid
      contextSummary
      createdAt
    }
  }
`;

export const FetchRecentExecutedTestCases = `
  query FetchRecentExecutedTestCases($projectUuid: ID!) {
    fetchRecentExecutedTestCases(projectUuid: $projectUuid) {
      uuid
      suiteUuid
      analysisSuiteUuid
      analysisIdentifier
      userStoryId
      testCaseId
      executionStatus
      agentReport
      agentReportStatus
      codeReport
      codeReportStatus
      verdictIntegrity
      integrityFlagged
      createdAt
      updatedAt
    }
  }
`;

export const CreateGitHubIssue = `
  mutation CreateGitHubIssue(
    $projectUuid: ID!
    $title: String!
    $body: String!
    $labels: [String!]
    $executedTestCaseUuid: ID
  ) {
    createGitHubIssue(
      projectUuid: $projectUuid
      title: $title
      body: $body
      labels: $labels
      executedTestCaseUuid: $executedTestCaseUuid
    ) {
      url
      number
      title
      screenshotAttached
      labelsApplied
      warnings
    }
  }
`;

export const SetupCheck = `
  query SetupCheck {
    setupCheck {
      projectUuid
      projectName
      appUrl
      plan
      stepsLeft
      stepsLimit
      resetAt
      commanderUrl
    }
  }
`;
