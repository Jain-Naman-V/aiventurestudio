import type {
  ApiDesign,
  ApprovalSection,
  ArchitecturePlan,
  BackendArchitecture,
  BlueprintArtifactType,
  BlueprintSummary,
  BuildArtifactType,
  BuildProgress,
  BuildReadiness,
  ChangeRequest,
  ChatAnalysis,
  CodexPrompt,
  ChatMessage,
  ComponentRegeneration,
  Competitor,
  DatabaseDesign,
  DatabaseMigrationPlan,
  DependencyGraph,
  DevelopmentTask,
  FrontendArchitecture,
  FounderFit,
  FounderFeedback,
  GapAnalysis,
  ModuleBuildPackage,
  MarketValidation,
  Opportunity,
  PRD,
  PreviewDeployment,
  ProductBuilderProgress,
  QAReport,
  RepositoryStructure,
  ResearchData,
  ReportVersion,
  ScreenPlan,
  SprintPlan,
  StartupReport,
  UserStories,
  UserProfile
} from "@aivs/shared";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

async function request<T>(path: string, token: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${apiUrl}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...init?.headers
    }
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || "API request failed");
  }

  return response.json() as Promise<T>;
}

export type ApiOpportunity = Opportunity & {
  id: string;
  score: number;
  createdAt: string;
  reports?: ApiReport[];
  research?: ResearchData | null;
  competitors?: Competitor[];
  validation?: MarketValidation | null;
  gaps?: Array<GapAnalysis["marketGaps"][number] & { id?: string }>;
  founderFit?: FounderFit | null;
};

export type ApiReport = {
  id: string;
  opportunityId: string;
  ceoReport: StartupReport["ceoAnalysis"];
  ctoReport: StartupReport["ctoAnalysis"];
  marketingReport: StartupReport["marketingAnalysis"];
  financeReport: StartupReport["financeAnalysis"];
  roadmap: StartupReport["roadmap"];
  createdAt: string;
  opportunity?: ApiOpportunity;
};

export type ChatSendResponse = ChatAnalysis & {
  changeRequest?: ChangeRequest | null;
};

export type BlueprintApproval = {
  id: string;
  opportunityId: string;
  section: ApprovalSection;
  approved: boolean;
  approvedAt?: string | null;
};

export type BlueprintRecord = {
  id: string;
  opportunityId: string;
  summaryJson: BlueprintSummary;
  approvedBlueprint?: BlueprintSummary | null;
  locked: boolean;
  lockedAt?: string | null;
};

export type BlueprintArtifactRecord<T = unknown> = {
  id: string;
  opportunityId: string;
  contentJson: T;
  createdAt: string;
  updatedAt: string;
};

export type BlueprintWorkspace = {
  blueprint: BlueprintRecord;
  approvals: BlueprintApproval[];
  artifacts: {
    prd?: BlueprintArtifactRecord<PRD> | null;
    stories?: BlueprintArtifactRecord<UserStories> | null;
    screens?: BlueprintArtifactRecord<ScreenPlan> | null;
    database?: BlueprintArtifactRecord<DatabaseDesign> | null;
    apis?: BlueprintArtifactRecord<ApiDesign> | null;
    architecture?: BlueprintArtifactRecord<ArchitecturePlan> | null;
    sprints?: BlueprintArtifactRecord<SprintPlan> | null;
  };
  versions: Array<{ id: string; type: string; snapshot: unknown; createdAt: string }>;
};

export type BuildArtifactRecord<T = unknown> = {
  id: string;
  opportunityId: string;
  contentJson: T;
  createdAt: string;
  updatedAt: string;
};

export type BuildWorkspace = {
  workspace: {
    id: string;
    opportunityId: string;
    knowledgeBase: unknown;
    createdAt: string;
    updatedAt: string;
  };
  readiness: BuildReadiness;
  artifacts: {
    repository?: BuildArtifactRecord<RepositoryStructure> | null;
    frontend?: BuildArtifactRecord<FrontendArchitecture> | null;
    backend?: BuildArtifactRecord<BackendArchitecture> | null;
    databaseMigration?: BuildArtifactRecord<DatabaseMigrationPlan> | null;
    modules: Array<{
      id: string;
      name: string;
      contentJson: unknown;
      status: string;
      tasks?: Array<{ id: string; title: string; contentJson: DevelopmentTask; status: string }>;
      prompts?: Array<{ id: string; title: string; contentJson: CodexPrompt }>;
    }>;
    tasks: Array<{ id: string; title: string; contentJson: DevelopmentTask; status: string }>;
    prompts: Array<{ id: string; title: string; contentJson: CodexPrompt }>;
    dependencyGraph?: BuildArtifactRecord<DependencyGraph> | null;
    progress?: BuildArtifactRecord<BuildProgress> | null;
  };
  promptVersions: Array<{ id: string; promptId?: string | null; title: string; snapshot: unknown; createdAt: string }>;
};

export type ProductBuilderDashboard = {
  modules: Array<{
    id: string;
    name: string;
    contentJson: unknown;
    status: string;
    moduleState?: {
      id: string;
      status: string;
      progressJson: ProductBuilderProgress & { note?: string };
    } | null;
    generatedModules: GeneratedModuleRecord[];
  }>;
  generatedModules: GeneratedModuleRecord[];
  repositoryState?: { id: string; contentJson: unknown } | null;
  buildVersions: Array<{ id: string; versionNumber: number; snapshotJson: unknown; createdAt: string }>;
  progress: {
    modulesTotal: number;
    generated: number;
    previewReady: number;
    approved: number;
    merged: number;
    overallCompletion: number;
  };
};

export type GeneratedModuleRecord = {
  id: string;
  opportunityId: string;
  buildModuleId: string;
  name: string;
  status: string;
  packageJson: ModuleBuildPackage;
  frontendCode: unknown;
  backendCode: unknown;
  databaseChanges: unknown;
  tests: unknown;
  docs: unknown;
  deploymentAssets: unknown;
  previews?: Array<{ id: string; previewUrl: string; buildStatus: string; deploymentLogs: string[] }>;
  qaReports?: Array<{ id: string; passed: boolean; contentJson: QAReport }>;
  feedback?: Array<{ id: string; message: string; impactJson: FounderFeedback; status: string }>;
  components?: Array<{ id: string; componentName: string; filePath: string; content: string; versionNumber: number }>;
  artifacts?: Array<{ id: string; type: string; path: string; content: string }>;
};

export const api = {
  profile: (token: string) => request<UserProfile>("/profile/me", token),
  saveProfile: (token: string, profile: Omit<UserProfile, "email">) =>
    request<UserProfile>("/profile", token, {
      method: "POST",
      body: JSON.stringify(profile)
    }),
  generateOpportunities: (token: string) =>
    request<ApiOpportunity[]>("/opportunities/generate", token, { method: "POST" }),
  opportunities: (token: string) => request<ApiOpportunity[]>("/opportunities", token),
  opportunity: (token: string, id: string) => request<ApiOpportunity>(`/opportunities/${id}`, token),
  generateReport: (token: string, opportunityId: string) =>
    request<ApiReport>("/reports/generate", token, {
      method: "POST",
      body: JSON.stringify({ opportunityId })
    }),
  report: (token: string, id: string) => request<ApiReport>(`/reports/${id}`, token),
  chatHistory: (token: string, opportunityId: string) =>
    request<ChatMessage[]>(`/api/chat/${opportunityId}`, token),
  sendChat: (token: string, opportunityId: string, message: string) =>
    request<ChatSendResponse>("/api/chat", token, {
      method: "POST",
      body: JSON.stringify({ opportunityId, message })
    }),
  pendingChanges: (token: string, opportunityId: string) =>
    request<ChangeRequest[]>(`/api/chat/${opportunityId}/changes`, token),
  applyChange: (token: string, id: string) =>
    request<{ changeRequest: ChangeRequest; opportunity: ApiOpportunity | null; version: ReportVersion; notification: string }>(`/api/chat/changes/${id}/apply`, token, {
      method: "POST"
    }),
  rejectChange: (token: string, id: string) =>
    request<ChangeRequest>(`/api/chat/changes/${id}/reject`, token, { method: "POST" }),
  versions: (token: string, opportunityId: string) =>
    request<ReportVersion[]>(`/api/chat/${opportunityId}/versions`, token),
  compareVersions: (token: string, opportunityId: string, a?: string, b?: string) => {
    const params = new URLSearchParams();
    if (a) params.set("a", a);
    if (b) params.set("b", b);
    const suffix = params.toString() ? `?${params.toString()}` : "";
    return request<{ versions: ReportVersion[]; comparison: unknown }>(`/api/chat/${opportunityId}/compare${suffix}`, token);
  },
  finalizeBlueprint: (token: string, opportunityId: string) =>
    request<BlueprintWorkspace>(`/blueprint/${opportunityId}/finalize`, token, { method: "POST" }),
  blueprint: (token: string, opportunityId: string) =>
    request<BlueprintWorkspace>(`/blueprint/${opportunityId}`, token),
  updateBlueprint: (token: string, opportunityId: string, summary: BlueprintSummary) =>
    request<{ blueprint: BlueprintRecord; approvals: BlueprintApproval[] }>(`/blueprint/${opportunityId}`, token, {
      method: "PATCH",
      body: JSON.stringify({ summary })
    }),
  approveBlueprintSection: (token: string, opportunityId: string, section: ApprovalSection, approved: boolean) =>
    request<{ approval: BlueprintApproval; approvals: BlueprintApproval[]; locked: boolean }>(`/blueprint/${opportunityId}/approve`, token, {
      method: "POST",
      body: JSON.stringify({ section, approved })
    }),
  generateBlueprintArtifact: (token: string, opportunityId: string, type: BlueprintArtifactType) =>
    request<{ type: BlueprintArtifactType; artifact: BlueprintArtifactRecord; consistency: { valid: boolean; warnings: string[] } }>(
      `/blueprint/${opportunityId}/generate`,
      token,
      {
        method: "POST",
        body: JSON.stringify({ type })
      }
    ),
  updateBlueprintArtifact: (token: string, opportunityId: string, type: BlueprintArtifactType, content: Record<string, unknown>, note?: string) =>
    request<{ type: BlueprintArtifactType; artifact: BlueprintArtifactRecord }>(`/blueprint/${opportunityId}/artifact`, token, {
      method: "PATCH",
      body: JSON.stringify({ type, content, note })
    }),
  blueprintVersions: (token: string, opportunityId: string, type?: string) =>
    request<Array<{ id: string; type: string; snapshot: unknown; createdAt: string }>>(
      `/blueprint/${opportunityId}/versions${type ? `?type=${encodeURIComponent(type)}` : ""}`,
      token
    ),
  buildWorkspace: (token: string, opportunityId: string) =>
    request<BuildWorkspace>(`/build/${opportunityId}`, token),
  buildReadiness: (token: string, opportunityId: string) =>
    request<BuildReadiness>(`/build/${opportunityId}/readiness`, token),
  generateBuildArtifact: (token: string, opportunityId: string, type: BuildArtifactType) =>
    request<{ type: BuildArtifactType; artifact: unknown }>(`/build/${opportunityId}/generate`, token, {
      method: "POST",
      body: JSON.stringify({ type })
    }),
  generateAllBuildArtifacts: (token: string, opportunityId: string) =>
    request<{ generated: Array<{ type: BuildArtifactType; artifact: unknown }>; workspace: BuildWorkspace }>(`/build/${opportunityId}/generate-all`, token, {
      method: "POST"
    }),
  analyzeBuildImpact: (token: string, opportunityId: string, changes: Record<string, unknown>) =>
    request<unknown>(`/build/${opportunityId}/impact`, token, {
      method: "POST",
      body: JSON.stringify({ changes })
    }),
  updateCodexPrompt: (token: string, opportunityId: string, promptId: string, content: Record<string, unknown>, title?: string) =>
    request<{ prompt: unknown; version: unknown }>(`/build/${opportunityId}/prompt`, token, {
      method: "PATCH",
      body: JSON.stringify({ promptId, content, title })
    }),
  buildPromptVersions: (token: string, opportunityId: string, promptId?: string) =>
    request<Array<{ id: string; promptId?: string | null; title: string; snapshot: unknown; createdAt: string }>>(
      `/build/${opportunityId}/prompt-versions${promptId ? `?promptId=${encodeURIComponent(promptId)}` : ""}`,
      token
    ),
  productBuilder: (token: string, opportunityId: string) =>
    request<ProductBuilderDashboard>(`/product-builder/${opportunityId}`, token),
  generateProductModule: (token: string, opportunityId: string, moduleId: string) =>
    request<{ generatedModule: GeneratedModuleRecord; buildPackage: ModuleBuildPackage; qaReport: unknown; preview: PreviewDeployment; version: unknown }>(
      `/product-builder/${opportunityId}/modules/${moduleId}/generate`,
      token,
      { method: "POST" }
    ),
  runProductQa: (token: string, opportunityId: string, generatedModuleId: string) =>
    request<{ qaReport: unknown }>(`/product-builder/${opportunityId}/generated/${generatedModuleId}/qa`, token, { method: "POST" }),
  createProductPreview: (token: string, opportunityId: string, generatedModuleId: string) =>
    request<PreviewDeployment>(`/product-builder/${opportunityId}/generated/${generatedModuleId}/preview`, token, { method: "POST" }),
  submitProductFeedback: (token: string, opportunityId: string, generatedModuleId: string, message: string) =>
    request<{ feedback: unknown; impact: FounderFeedback }>(`/product-builder/${opportunityId}/generated/${generatedModuleId}/feedback`, token, {
      method: "POST",
      body: JSON.stringify({ message })
    }),
  regenerateProductComponent: (token: string, opportunityId: string, feedbackId: string, componentName?: string) =>
    request<{ component: unknown; regeneration: ComponentRegeneration }>(`/product-builder/${opportunityId}/feedback/regenerate`, token, {
      method: "POST",
      body: JSON.stringify({ feedbackId, componentName })
    }),
  productUiReview: (token: string, opportunityId: string, generatedModuleId: string) =>
    request<unknown>(`/product-builder/${opportunityId}/generated/${generatedModuleId}/ui-review`, token, { method: "POST" }),
  approveProductModule: (token: string, opportunityId: string, generatedModuleId: string) =>
    request<GeneratedModuleRecord>(`/product-builder/${opportunityId}/generated/${generatedModuleId}/approve`, token, { method: "POST" }),
  mergeProductModule: (token: string, opportunityId: string, generatedModuleId: string) =>
    request<GeneratedModuleRecord>(`/product-builder/${opportunityId}/generated/${generatedModuleId}/merge`, token, { method: "POST" }),
  productBuildVersions: (token: string, opportunityId: string, generatedModuleId?: string) =>
    request<Array<{ id: string; versionNumber: number; snapshotJson: unknown; createdAt: string }>>(
      `/product-builder/${opportunityId}/versions${generatedModuleId ? `?generatedModuleId=${encodeURIComponent(generatedModuleId)}` : ""}`,
      token
    )
};
