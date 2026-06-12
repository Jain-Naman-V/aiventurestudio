import { z } from "zod";

export const userProfileSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  skills: z.array(z.string().min(1)).min(1),
  budget: z.number().nonnegative(),
  availableTime: z.string().min(1),
  goal: z.string().min(1),
  experienceLevel: z.string().optional(),
  industryInterest: z.string().optional(),
  riskAppetite: z.string().optional(),
  businessType: z.string().optional(),
  revenueGoal: z.string().optional(),
  teamSize: z.string().optional(),
  location: z.string().optional()
});

export const opportunitySchema = z.object({
  id: z.string().optional(),
  idea: z.string().min(1),
  description: z.string().min(1),
  demandScore: z.number().int().min(0).max(100),
  competitionScore: z.number().int().min(0).max(100),
  revenueScore: z.number().int().min(0).max(100),
  overallScore: z.number().int().min(0).max(100)
});

export const opportunitiesSchema = z.object({
  opportunities: z.array(opportunitySchema).length(5)
});

export const ceoAnalysisSchema = z.object({
  marketPotential: z.string().min(1),
  recommendation: z.string().min(1)
});

export const ctoAnalysisSchema = z.object({
  complexity: z.string().min(1),
  timeline: z.string().min(1),
  stack: z.array(z.string().min(1)).min(1)
});

export const marketingAnalysisSchema = z.object({
  channels: z.array(z.string().min(1)).min(1),
  strategy: z.string().min(1)
});

export const financeAnalysisSchema = z.object({
  revenueModel: z.string().min(1),
  pricing: z.string().min(1),
  startupCost: z.string().min(1)
});

export const roadmapWeekSchema = z.object({
  week: z.number().int().min(1).max(4),
  tasks: z.array(z.string().min(1)).min(1),
  deliverables: z.array(z.string().min(1)).min(1),
  estimatedTime: z.string().min(1)
});

export const roadmapSchema = z.object({
  weeks: z.array(roadmapWeekSchema).length(4)
});

export const startupReportSchema = z.object({
  opportunity: opportunitySchema,
  score: z.number().int().min(0).max(100),
  ceoAnalysis: ceoAnalysisSchema,
  ctoAnalysis: ctoAnalysisSchema,
  marketingAnalysis: marketingAnalysisSchema,
  financeAnalysis: financeAnalysisSchema,
  roadmap: roadmapSchema
});

export const sourceSchema = z.object({
  title: z.string().min(1),
  url: z.string().url(),
  sourceType: z.string().default("Web")
});

export const researchDataSchema = z.object({
  marketSummary: z.string().min(1),
  painPoints: z.array(z.string().min(1)).min(1),
  trends: z.array(z.string().min(1)).min(1),
  sources: z.array(sourceSchema).min(1)
});

export const competitorSchema = z.object({
  name: z.string().min(1),
  website: z.string().url(),
  description: z.string().min(1),
  strengths: z.array(z.string().min(1)).min(1),
  weaknesses: z.array(z.string().min(1)).min(1),
  targetAudience: z.string().min(1),
  pricingModel: z.string().min(1)
});

export const competitorIntelligenceSchema = z.object({
  competitors: z.array(competitorSchema).min(3).max(10)
});

export const marketValidationSchema = z.object({
  marketScore: z.number().int().min(0).max(100),
  growthScore: z.number().int().min(0).max(100),
  competitionScore: z.number().int().min(0).max(100),
  validationSummary: z.string().min(1),
  evidence: z.array(z.string().min(1)).min(2)
});

export const gapSchema = z.object({
  title: z.string().min(1),
  description: z.string().min(1),
  opportunityLevel: z.enum(["Low", "Medium", "High"])
});

export const gapAnalysisSchema = z.object({
  marketGaps: z.array(gapSchema).min(1)
});

export const founderFitSchema = z.object({
  fitScore: z.number().int().min(0).max(100),
  strengths: z.array(z.string().min(1)).min(1),
  risks: z.array(z.string().min(1)).min(1),
  recommendation: z.string().min(1)
});

export const chatIntentSchema = z.enum(["question", "update", "pivot"]);
export const chatCategorySchema = z.enum([
  "revenue",
  "pricing",
  "mvp",
  "technical",
  "investors",
  "competitors",
  "marketing",
  "growth",
  "fundraising",
  "roadmap",
  "founder-fit",
  "general"
]);

export const suggestedChangeSchema = z.object({
  field: z.string().min(1),
  currentValue: z.unknown().optional(),
  proposedValue: z.unknown(),
  reason: z.string().min(1).optional()
});

export const chatAnalysisSchema = z.object({
  category: chatCategorySchema,
  answer: z.string().min(1),
  suggestedChanges: z.array(suggestedChangeSchema).default([]),
  confidence: z.number().min(0).max(1)
});

export const chatMessageSchema = z.object({
  id: z.string(),
  role: z.enum(["user", "assistant"]),
  content: z.string(),
  metadata: z.record(z.unknown()).nullable().optional(),
  createdAt: z.string()
});

export const changeRequestSchema = z.object({
  id: z.string(),
  opportunityId: z.string(),
  changesJson: z.record(z.unknown()),
  status: z.enum(["pending", "applied", "rejected"]),
  createdAt: z.string()
});

export const reportVersionSchema = z.object({
  id: z.string(),
  opportunityId: z.string(),
  versionNumber: z.number().int().min(1),
  snapshotJson: z.record(z.unknown()),
  createdAt: z.string()
});

export const blueprintSummarySchema = z.object({
  startupName: z.string().min(1),
  oneLinePitch: z.string().min(1),
  problem: z.string().min(1),
  targetAudience: z.string().min(1),
  valueProposition: z.string().min(1),
  revenueModel: z.string().min(1),
  pricingModel: z.string().min(1),
  businessType: z.string().min(1),
  marketPositioning: z.string().min(1),
  competitors: z.array(z.string().min(1)).min(1),
  uniqueAdvantage: z.string().min(1),
  mvpGoal: z.string().min(1),
  launchGoal: z.string().min(1)
});

export const approvalSectionSchema = z.enum([
  "problem",
  "targetAudience",
  "valueProposition",
  "revenueModel",
  "pricingStrategy",
  "mvpScope",
  "launchGoal"
]);

export const prdSchema = z.object({
  vision: z.string().min(1),
  goals: z.array(z.string().min(1)).min(1),
  users: z.array(z.string().min(1)).min(1),
  userPersonas: z.array(z.object({
    name: z.string().min(1),
    description: z.string().min(1),
    needs: z.array(z.string().min(1)).min(1)
  })).min(1),
  features: z.array(z.object({
    name: z.string().min(1),
    description: z.string().min(1),
    priority: z.enum(["Must Have", "Should Have", "Could Have"])
  })).min(1),
  successMetrics: z.array(z.string().min(1)).min(1),
  businessRequirements: z.array(z.string().min(1)).min(1),
  technicalRequirements: z.array(z.string().min(1)).min(1),
  nonGoals: z.array(z.string().min(1)).min(1)
});

export const userStoriesSchema = z.object({
  epics: z.array(z.object({
    epic: z.string().min(1),
    features: z.array(z.object({
      feature: z.string().min(1),
      userStories: z.array(z.object({
        story: z.string().min(1),
        acceptanceCriteria: z.array(z.string().min(1)).min(1)
      })).min(1)
    })).min(1)
  })).min(1)
});

export const screenPlanSchema = z.object({
  sitemap: z.array(z.string().min(1)).min(1),
  screens: z.array(z.object({
    name: z.string().min(1),
    purpose: z.string().min(1),
    components: z.array(z.string().min(1)).min(1),
    actions: z.array(z.string().min(1)).min(1),
    dataRequired: z.array(z.string().min(1)).min(1)
  })).min(1)
});

export const databaseDesignSchema = z.object({
  entities: z.array(z.object({
    name: z.string().min(1),
    fields: z.array(z.string().min(1)).min(1),
    relationships: z.array(z.string()).default([]),
    indexes: z.array(z.string()).default([])
  })).min(1),
  requiredTables: z.array(z.string().min(1)).min(1)
});

export const apiDesignSchema = z.object({
  endpoints: z.array(z.object({
    method: z.enum(["GET", "POST", "PUT", "PATCH", "DELETE"]),
    path: z.string().min(1),
    purpose: z.string().min(1),
    request: z.record(z.unknown()).default({}),
    response: z.record(z.unknown()).default({}),
    validationRules: z.array(z.string()).default([]),
    errorResponses: z.array(z.string()).default([])
  })).min(1)
});

export const architecturePlanSchema = z.object({
  frontend: z.string().min(1),
  backend: z.string().min(1),
  database: z.string().min(1),
  authentication: z.string().min(1),
  storage: z.string().min(1),
  caching: z.string().min(1),
  deployment: z.string().min(1),
  scalability: z.string().min(1),
  estimatedCost: z.string().min(1),
  complexityScore: z.number().int().min(1).max(100),
  buildTimeEstimate: z.string().min(1),
  recommendedStack: z.array(z.string().min(1)).min(1)
});

export const sprintPlanSchema = z.object({
  sprints: z.array(z.object({
    sprint: z.number().int().min(1).max(4),
    goals: z.array(z.string().min(1)).min(1),
    tasks: z.array(z.string().min(1)).min(1),
    dependencies: z.array(z.string()).default([]),
    estimatedHours: z.number().int().min(1),
    priority: z.enum(["High", "Medium", "Low"]),
    developerNotes: z.string().min(1)
  })).length(4)
});

export const blueprintArtifactTypeSchema = z.enum([
  "prd",
  "stories",
  "screens",
  "database",
  "apis",
  "architecture",
  "sprints"
]);

export const buildArtifactTypeSchema = z.enum([
  "repository",
  "frontend",
  "backend",
  "databaseMigration",
  "modules",
  "tasks",
  "prompts",
  "dependencyGraph",
  "knowledgeBase",
  "progress"
]);

export const buildReadinessSchema = z.object({
  ready: z.boolean(),
  missingSections: z.array(z.string()),
  completedSections: z.array(z.string()),
  message: z.string()
});

export const repositoryStructureSchema = z.object({
  root: z.string().min(1),
  directories: z.array(z.object({
    path: z.string().min(1),
    purpose: z.string().min(1)
  })).min(1),
  files: z.array(z.object({
    path: z.string().min(1),
    purpose: z.string().min(1)
  })).min(1),
  conventions: z.array(z.string().min(1)).min(1)
});

export const frontendArchitectureSchema = z.object({
  pages: z.array(z.string().min(1)).min(1),
  layouts: z.array(z.string().min(1)).min(1),
  components: z.array(z.object({
    name: z.string().min(1),
    purpose: z.string().min(1),
    dependsOn: z.array(z.string()).default([])
  })).min(1),
  hooks: z.array(z.string()).default([]),
  stores: z.array(z.string()).default([]),
  routes: z.array(z.string().min(1)).min(1),
  forms: z.array(z.string()).default([]),
  tables: z.array(z.string()).default([]),
  charts: z.array(z.string()).default([])
});

export const backendArchitectureSchema = z.object({
  modules: z.array(z.object({
    name: z.string().min(1),
    controllers: z.array(z.string()).default([]),
    services: z.array(z.string()).default([]),
    dtos: z.array(z.string()).default([]),
    repositories: z.array(z.string()).default([]),
    validators: z.array(z.string()).default([]),
    events: z.array(z.string()).default([])
  })).min(1)
});

export const databaseMigrationPlanSchema = z.object({
  prismaSchema: z.string().min(1),
  migrations: z.array(z.string().min(1)).min(1),
  indexes: z.array(z.string()).default([]),
  relationships: z.array(z.string()).default([]),
  validationRules: z.array(z.string()).default([])
});

export const buildModuleSchema = z.object({
  name: z.string().min(1),
  description: z.string().min(1),
  dependencies: z.array(z.string()).default([]),
  requiredApis: z.array(z.string()).default([]),
  requiredDatabaseTables: z.array(z.string()).default([]),
  requiredUiComponents: z.array(z.string()).default([]),
  acceptanceCriteria: z.array(z.string().min(1)).min(1),
  complexityScore: z.number().int().min(1).max(100),
  estimatedHours: z.number().int().min(1)
});

export const buildModulesSchema = z.object({
  modules: z.array(buildModuleSchema).min(1)
});

export const developmentTaskSchema = z.object({
  moduleName: z.string().min(1),
  task: z.string().min(1),
  files: z.array(z.string().min(1)).min(1),
  acceptanceCriteria: z.array(z.string().min(1)).min(1),
  dependencies: z.array(z.string()).default([]),
  priority: z.enum(["High", "Medium", "Low"]),
  estimatedHours: z.number().int().min(1)
});

export const developmentTasksSchema = z.object({
  tasks: z.array(developmentTaskSchema).min(1)
});

export const codexPromptSchema = z.object({
  moduleName: z.string().min(1),
  title: z.string().min(1),
  prompt: z.string().min(1),
  files: z.array(z.string()).default([]),
  testingRequirements: z.array(z.string()).default([]),
  acceptanceCriteria: z.array(z.string()).default([])
});

export const codexPromptsSchema = z.object({
  prompts: z.array(codexPromptSchema).min(1)
});

export const dependencyGraphSchema = z.object({
  nodes: z.array(z.string().min(1)).min(1),
  edges: z.array(z.object({
    from: z.string().min(1),
    to: z.string().min(1),
    reason: z.string().min(1)
  })).default([]),
  generationOrder: z.array(z.string().min(1)).min(1)
});

export const buildProgressSchema = z.object({
  blueprint: z.number().int().min(0).max(100),
  frontend: z.number().int().min(0).max(100),
  backend: z.number().int().min(0).max(100),
  database: z.number().int().min(0).max(100),
  devops: z.number().int().min(0).max(100),
  overall: z.number().int().min(0).max(100)
});

export const changeImpactSchema = z.object({
  affectedScreens: z.array(z.string()).default([]),
  affectedApis: z.array(z.string()).default([]),
  affectedDatabaseTables: z.array(z.string()).default([]),
  affectedTasks: z.array(z.string()).default([]),
  affectedModules: z.array(z.string()).default([])
});

export const generatedFileSchema = z.object({
  path: z.string().min(1),
  type: z.enum(["frontend", "backend", "database", "test", "documentation", "deployment"]),
  language: z.string().min(1),
  content: z.string().min(1),
  description: z.string().min(1)
});

export const moduleBuildPackageSchema = z.object({
  moduleId: z.string().min(1),
  moduleName: z.string().min(1),
  status: z.enum(["draft", "qa_failed", "qa_passed", "preview_ready", "feedback_requested", "approved", "merged"]),
  frontendCode: z.array(generatedFileSchema).default([]),
  backendCode: z.array(generatedFileSchema).default([]),
  databaseChanges: z.array(generatedFileSchema).default([]),
  tests: z.array(generatedFileSchema).default([]),
  docs: z.array(generatedFileSchema).default([]),
  deploymentAssets: z.array(generatedFileSchema).default([]),
  generatedAt: z.string().min(1)
});

export const qaReportSchema = z.object({
  passed: z.boolean(),
  summary: z.string().min(1),
  checks: z.array(z.object({
    name: z.string().min(1),
    status: z.enum(["pass", "fail", "warning"]),
    details: z.string().min(1)
  })).min(1),
  requiredFixes: z.array(z.string()).default([])
});

export const previewDeploymentSchema = z.object({
  previewUrl: z.string().min(1),
  buildStatus: z.enum(["queued", "building", "ready", "failed"]),
  deploymentLogs: z.array(z.string()).default([])
});

export const founderFeedbackSchema = z.object({
  message: z.string().min(1),
  affectedComponents: z.array(z.string()).default([]),
  affectedPages: z.array(z.string()).default([]),
  affectedModules: z.array(z.string()).default([]),
  status: z.enum(["open", "analyzed", "regenerated", "closed"]).default("open")
});

export const componentRegenerationSchema = z.object({
  componentName: z.string().min(1),
  filePath: z.string().min(1),
  content: z.string().min(1),
  reason: z.string().min(1)
});

export const uiReviewSchema = z.object({
  score: z.number().int().min(0).max(100),
  suggestions: z.array(z.object({
    area: z.string().min(1),
    recommendation: z.string().min(1),
    priority: z.enum(["High", "Medium", "Low"])
  })).default([]),
  accessibilityNotes: z.array(z.string()).default([]),
  responsiveNotes: z.array(z.string()).default([])
});

export const productBuilderProgressSchema = z.object({
  moduleProgress: z.number().int().min(0).max(100),
  frontendProgress: z.number().int().min(0).max(100),
  backendProgress: z.number().int().min(0).max(100),
  databaseProgress: z.number().int().min(0).max(100),
  qaProgress: z.number().int().min(0).max(100),
  previewStatus: z.enum(["not_started", "queued", "ready", "failed"]),
  overallCompletion: z.number().int().min(0).max(100)
});

export type UserProfile = z.infer<typeof userProfileSchema>;
export type Opportunity = z.infer<typeof opportunitySchema>;
export type CEOAnalysis = z.infer<typeof ceoAnalysisSchema>;
export type CTOAnalysis = z.infer<typeof ctoAnalysisSchema>;
export type MarketingAnalysis = z.infer<typeof marketingAnalysisSchema>;
export type FinanceAnalysis = z.infer<typeof financeAnalysisSchema>;
export type Roadmap = z.infer<typeof roadmapSchema>;
export type StartupReport = z.infer<typeof startupReportSchema>;
export type Source = z.infer<typeof sourceSchema>;
export type ResearchData = z.infer<typeof researchDataSchema>;
export type Competitor = z.infer<typeof competitorSchema>;
export type CompetitorIntelligence = z.infer<typeof competitorIntelligenceSchema>;
export type MarketValidation = z.infer<typeof marketValidationSchema>;
export type GapAnalysis = z.infer<typeof gapAnalysisSchema>;
export type FounderFit = z.infer<typeof founderFitSchema>;
export type ChatIntent = z.infer<typeof chatIntentSchema>;
export type ChatCategory = z.infer<typeof chatCategorySchema>;
export type SuggestedChange = z.infer<typeof suggestedChangeSchema>;
export type ChatAnalysis = z.infer<typeof chatAnalysisSchema>;
export type ChatMessage = z.infer<typeof chatMessageSchema>;
export type ChangeRequest = z.infer<typeof changeRequestSchema>;
export type ReportVersion = z.infer<typeof reportVersionSchema>;
export type BlueprintSummary = z.infer<typeof blueprintSummarySchema>;
export type ApprovalSection = z.infer<typeof approvalSectionSchema>;
export type PRD = z.infer<typeof prdSchema>;
export type UserStories = z.infer<typeof userStoriesSchema>;
export type ScreenPlan = z.infer<typeof screenPlanSchema>;
export type DatabaseDesign = z.infer<typeof databaseDesignSchema>;
export type ApiDesign = z.infer<typeof apiDesignSchema>;
export type ArchitecturePlan = z.infer<typeof architecturePlanSchema>;
export type SprintPlan = z.infer<typeof sprintPlanSchema>;
export type BlueprintArtifactType = z.infer<typeof blueprintArtifactTypeSchema>;
export type BuildArtifactType = z.infer<typeof buildArtifactTypeSchema>;
export type BuildReadiness = z.infer<typeof buildReadinessSchema>;
export type RepositoryStructure = z.infer<typeof repositoryStructureSchema>;
export type FrontendArchitecture = z.infer<typeof frontendArchitectureSchema>;
export type BackendArchitecture = z.infer<typeof backendArchitectureSchema>;
export type DatabaseMigrationPlan = z.infer<typeof databaseMigrationPlanSchema>;
export type BuildModule = z.infer<typeof buildModuleSchema>;
export type BuildModules = z.infer<typeof buildModulesSchema>;
export type DevelopmentTask = z.infer<typeof developmentTaskSchema>;
export type DevelopmentTasks = z.infer<typeof developmentTasksSchema>;
export type CodexPrompt = z.infer<typeof codexPromptSchema>;
export type CodexPrompts = z.infer<typeof codexPromptsSchema>;
export type DependencyGraph = z.infer<typeof dependencyGraphSchema>;
export type BuildProgress = z.infer<typeof buildProgressSchema>;
export type ChangeImpact = z.infer<typeof changeImpactSchema>;
export type GeneratedFile = z.infer<typeof generatedFileSchema>;
export type ModuleBuildPackage = z.infer<typeof moduleBuildPackageSchema>;
export type QAReport = z.infer<typeof qaReportSchema>;
export type PreviewDeployment = z.infer<typeof previewDeploymentSchema>;
export type FounderFeedback = z.infer<typeof founderFeedbackSchema>;
export type ComponentRegeneration = z.infer<typeof componentRegenerationSchema>;
export type UIReview = z.infer<typeof uiReviewSchema>;
export type ProductBuilderProgress = z.infer<typeof productBuilderProgressSchema>;
