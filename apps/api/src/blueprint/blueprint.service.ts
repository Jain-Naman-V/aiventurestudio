import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import {
  ApprovalSection,
  BlueprintArtifactType,
  BlueprintSummary,
  apiDesignSchema,
  architecturePlanSchema,
  approvalSectionSchema,
  blueprintSummarySchema,
  databaseDesignSchema,
  prdSchema,
  screenPlanSchema,
  sprintPlanSchema,
  userStoriesSchema
} from "@aivs/shared";
import { z } from "zod";
import { AiJsonService } from "../agents/ai-json.service";
import { PrismaService } from "../prisma/prisma.service";
import { blueprintPrompt } from "../prompts/blueprint.prompt";
import { ConsistencyValidatorService } from "./consistency-validator.service";

const approvalSections: ApprovalSection[] = [
  "problem",
  "targetAudience",
  "valueProposition",
  "revenueModel",
  "pricingStrategy",
  "mvpScope",
  "launchGoal"
];

@Injectable()
export class BlueprintService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ai: AiJsonService,
    private readonly consistency: ConsistencyValidatorService
  ) {}

  async finalize(userId: string, opportunityId: string): Promise<unknown> {
    await this.requireOpportunity(userId, opportunityId);
    const existing = await this.prisma.startupBlueprint.findUnique({ where: { opportunityId } }).catch(() => null);
    if (existing) return this.workspace(userId, opportunityId);

    const context = await this.buildContext(userId, opportunityId);
    const summary = await this.generateSummary(context);
    const blueprint = await this.prisma.startupBlueprint.create({
      data: { opportunityId, summaryJson: summary as never }
    });
    await this.ensureApprovals(opportunityId);
    await this.version(opportunityId, "summary", summary);
    return { blueprint, approvals: await this.approvals(opportunityId), artifacts: {}, versions: [] };
  }

  async workspace(userId: string, opportunityId: string): Promise<unknown> {
    await this.requireOpportunity(userId, opportunityId);
    const blueprint = await this.prisma.startupBlueprint.findUnique({ where: { opportunityId } }).catch(() => null);
    if (!blueprint) return this.finalize(userId, opportunityId);
    await this.ensureApprovals(opportunityId);

    const [approvals, versions, prd, stories, screens, database, apis, architecture, sprints] = await Promise.all([
      this.approvals(opportunityId),
      this.prisma.blueprintVersion.findMany({ where: { opportunityId }, orderBy: { createdAt: "desc" } }),
      this.prisma.pRD.findUnique({ where: { opportunityId } }),
      this.prisma.userStory.findUnique({ where: { opportunityId } }),
      this.prisma.screenPlan.findUnique({ where: { opportunityId } }),
      this.prisma.databaseSchema.findUnique({ where: { opportunityId } }),
      this.prisma.apiDesign.findUnique({ where: { opportunityId } }),
      this.prisma.architecturePlan.findUnique({ where: { opportunityId } }),
      this.prisma.sprintPlan.findUnique({ where: { opportunityId } })
    ]);

    return {
      blueprint,
      approvals,
      artifacts: {
        prd,
        stories,
        screens,
        database,
        apis,
        architecture,
        sprints
      },
      versions
    };
  }

  async updateSummary(userId: string, opportunityId: string, summary: Record<string, unknown>) {
    await this.requireOpportunity(userId, opportunityId);
    const parsed = blueprintSummarySchema.parse(summary);
    const existing = await this.prisma.startupBlueprint.findUnique({ where: { opportunityId } });
    if (existing?.locked) throw new BadRequestException("Blueprint is locked. Unlocking is not supported after founder approval.");

    const blueprint = await this.prisma.startupBlueprint.upsert({
      where: { opportunityId },
      update: { summaryJson: parsed as never },
      create: { opportunityId, summaryJson: parsed as never }
    });
    await this.version(opportunityId, "summary", parsed);
    return { blueprint, approvals: await this.approvals(opportunityId) };
  }

  async approve(userId: string, opportunityId: string, section: string, approved: boolean) {
    await this.requireOpportunity(userId, opportunityId);
    const parsedSection = approvalSectionSchema.parse(section);
    const approval = await this.prisma.blueprintApproval.upsert({
      where: { opportunityId_section: { opportunityId, section: parsedSection } },
      update: { approved, approvedAt: approved ? new Date() : null },
      create: { opportunityId, section: parsedSection, approved, approvedAt: approved ? new Date() : null }
    });
    const approvals = await this.approvals(opportunityId);
    const locked = approvals.every((item) => item.approved);
    if (locked) await this.lockBlueprint(opportunityId);
    return { approval, approvals, locked };
  }

  async generateArtifact(userId: string, opportunityId: string, type: BlueprintArtifactType) {
    await this.requireOpportunity(userId, opportunityId);
    const approvedBlueprint = await this.approvedBlueprint(opportunityId);
    const artifact = await this.generateArtifactContent(type, approvedBlueprint);
    const consistency = this.consistency.validateArtifactContext(approvedBlueprint, artifact);
    const saved = await this.saveArtifact(opportunityId, type, artifact);
    await this.version(opportunityId, type, { artifact, consistency });
    return { type, artifact: saved, consistency };
  }

  async updateArtifact(userId: string, opportunityId: string, type: BlueprintArtifactType, content: Record<string, unknown>, note?: string) {
    await this.requireOpportunity(userId, opportunityId);
    const parsed = this.schemaFor(type).parse(content);
    const saved = await this.saveArtifact(opportunityId, type, parsed);
    await this.version(opportunityId, type, { artifact: parsed, edited: true, note });
    return { type, artifact: saved };
  }

  async versions(userId: string, opportunityId: string, type?: string) {
    await this.requireOpportunity(userId, opportunityId);
    return this.prisma.blueprintVersion.findMany({
      where: { opportunityId, ...(type ? { type } : {}) },
      orderBy: { createdAt: "desc" }
    });
  }

  private async requireOpportunity(userId: string, opportunityId: string) {
    const opportunity = await this.prisma.opportunity.findFirst({
      where: { id: opportunityId, userId },
      include: {
        research: true,
        competitors: true,
        validation: true,
        founderFit: true,
        gaps: true,
        reports: { orderBy: { createdAt: "desc" }, take: 1 },
        changeRequests: { orderBy: { createdAt: "desc" } },
        reportVersions: { orderBy: { versionNumber: "desc" }, take: 1 },
        chats: { include: { messages: { orderBy: { createdAt: "asc" } } } }
      }
    });
    if (!opportunity) throw new NotFoundException("Opportunity not found");
    return opportunity;
  }

  private async buildContext(userId: string, opportunityId: string) {
    const opportunity = await this.requireOpportunity(userId, opportunityId);
    return {
      opportunity,
      research: opportunity.research,
      validation: opportunity.validation,
      competitors: opportunity.competitors,
      founderFit: opportunity.founderFit,
      roadmap: opportunity.reports[0]?.roadmap ?? null,
      founderCopilotDiscussions: opportunity.chats.flatMap((chat) => chat.messages).slice(-16),
      appliedChanges: opportunity.changeRequests.filter((change) => change.status === "applied"),
      latestVersion: opportunity.reportVersions[0] ?? null
    };
  }

  private async generateSummary(context: unknown): Promise<BlueprintSummary> {
    try {
      return await this.ai.completeRoutedJson(
        "report",
        blueprintPrompt.startupSummary,
        JSON.stringify(context),
        blueprintSummarySchema
      );
    } catch {
      const data = context as { opportunity?: { idea: string; description: string; score: number; revenueScore: number; competitors?: unknown[]; user?: { businessType?: string | null } } };
      const opportunity = data.opportunity;
      const name = opportunity?.idea ?? "Startup Blueprint";
      return blueprintSummarySchema.parse({
        startupName: name,
        oneLinePitch: `${name} helps a focused customer segment solve a painful workflow with an AI-assisted SaaS product.`,
        problem: opportunity?.description ?? "Target users need a faster, simpler way to complete a repeated business workflow.",
        targetAudience: "Early adopters in the niche segment identified during validation",
        valueProposition: "Save time, reduce manual work, and produce better business outputs through a focused AI workflow.",
        revenueModel: "Subscription SaaS with optional paid setup and premium templates",
        pricingModel: "Starter at ₹499/month, Pro at ₹1,499/month, Agency at ₹4,999/month",
        businessType: "Micro SaaS",
        marketPositioning: `Niche, affordable alternative to broad tools with faster setup and founder-led support.`,
        competitors: ["Manual spreadsheets", "Generic AI assistants", "Niche SaaS incumbents"],
        uniqueAdvantage: "Combines narrow positioning, AI automation, and lean pricing for the founder's chosen audience.",
        mvpGoal: "Launch one core workflow that produces a valuable output in under five minutes.",
        launchGoal: "Recruit 20 beta users, convert 5 paid pilots, and validate retention before expanding scope."
      });
    }
  }

  private async ensureApprovals(opportunityId: string) {
    await Promise.all(
      approvalSections.map((section) =>
        this.prisma.blueprintApproval.upsert({
          where: { opportunityId_section: { opportunityId, section } },
          update: {},
          create: { opportunityId, section, approved: false }
        })
      )
    );
  }

  private approvals(opportunityId: string) {
    return this.prisma.blueprintApproval.findMany({ where: { opportunityId }, orderBy: { section: "asc" } });
  }

  private async lockBlueprint(opportunityId: string) {
    const blueprint = await this.prisma.startupBlueprint.findUnique({ where: { opportunityId } });
    if (!blueprint) throw new BadRequestException("Generate the startup blueprint before approval.");
    if (blueprint.locked) return blueprint;
    const summary = blueprintSummarySchema.parse(blueprint.summaryJson);
    await this.version(opportunityId, "approvedBlueprint", summary);
    return this.prisma.startupBlueprint.update({
      where: { opportunityId },
      data: { locked: true, lockedAt: new Date(), approvedBlueprint: summary as never }
    });
  }

  private async approvedBlueprint(opportunityId: string) {
    const blueprint = await this.prisma.startupBlueprint.findUnique({ where: { opportunityId } });
    if (!blueprint?.locked || !blueprint.approvedBlueprint) {
      throw new BadRequestException("All founder approvals are required before generating blueprint sections.");
    }
    return this.consistency.validateApprovedBlueprint(blueprintSummarySchema.parse(blueprint.approvedBlueprint));
  }

  private async generateArtifactContent(type: BlueprintArtifactType, blueprint: BlueprintSummary) {
    const schema = this.schemaFor(type);
    try {
      return await this.ai.completeRoutedJson(
        "report",
        blueprintPrompt.artifact(type),
        JSON.stringify({ approvedBlueprint: blueprint, schema: schema.describe?.("schema") }),
        schema
      );
    } catch {
      return this.fallbackArtifact(type, blueprint);
    }
  }

  private schemaFor(type: BlueprintArtifactType): z.Schema<Record<string, unknown>> {
    const schemas = {
      prd: prdSchema,
      stories: userStoriesSchema,
      screens: screenPlanSchema,
      database: databaseDesignSchema,
      apis: apiDesignSchema,
      architecture: architecturePlanSchema,
      sprints: sprintPlanSchema
    };
    return schemas[type] as z.Schema<Record<string, unknown>>;
  }

  private async saveArtifact(opportunityId: string, type: BlueprintArtifactType, content: Record<string, unknown>) {
    const data = { contentJson: content as never };
    const create = { opportunityId, contentJson: content as never };
    switch (type) {
      case "prd":
        return this.prisma.pRD.upsert({ where: { opportunityId }, update: data, create });
      case "stories":
        return this.prisma.userStory.upsert({ where: { opportunityId }, update: data, create });
      case "screens":
        return this.prisma.screenPlan.upsert({ where: { opportunityId }, update: data, create });
      case "database":
        return this.prisma.databaseSchema.upsert({ where: { opportunityId }, update: data, create });
      case "apis":
        return this.prisma.apiDesign.upsert({ where: { opportunityId }, update: data, create });
      case "architecture":
        return this.prisma.architecturePlan.upsert({ where: { opportunityId }, update: data, create });
      case "sprints":
        return this.prisma.sprintPlan.upsert({ where: { opportunityId }, update: data, create });
    }
  }

  private version(opportunityId: string, type: string, snapshot: unknown) {
    return this.prisma.blueprintVersion.create({
      data: { opportunityId, type, snapshot: snapshot as never }
    });
  }

  private fallbackArtifact(type: BlueprintArtifactType, blueprint: BlueprintSummary) {
    const feature = blueprint.mvpGoal;
    const artifacts = {
      prd: {
        vision: blueprint.oneLinePitch,
        goals: [blueprint.launchGoal, "Validate paid demand before code expansion", "Keep MVP scope locked to approved direction"],
        users: [blueprint.targetAudience],
        userPersonas: [
          { name: "Primary Buyer", description: blueprint.targetAudience, needs: [blueprint.problem, blueprint.valueProposition] }
        ],
        features: [
          { name: "Onboarding", description: "Capture user context and desired outcome.", priority: "Must Have" },
          { name: "Core AI Workflow", description: feature, priority: "Must Have" },
          { name: "Saved Outputs", description: "Store and revisit generated outputs.", priority: "Should Have" }
        ],
        successMetrics: ["5 paid pilots", "20 beta users", "40% weekly active usage"],
        businessRequirements: [blueprint.revenueModel, blueprint.pricingModel],
        technicalRequirements: ["Authentication", "PostgreSQL persistence", "Structured AI outputs", "Usage analytics"],
        nonGoals: ["Code generation", "Enterprise permissions", "Complex integrations before validation"]
      },
      stories: {
        epics: [
          {
            epic: "MVP Workflow",
            features: [
              {
                feature: "Core AI workflow",
                userStories: [
                  {
                    story: `As ${blueprint.targetAudience}, I want ${blueprint.mvpGoal} so that I can solve ${blueprint.problem}.`,
                    acceptanceCriteria: ["User can enter context", "AI returns structured output", "Output can be saved and edited"]
                  }
                ]
              }
            ]
          }
        ]
      },
      screens: {
        sitemap: ["Login", "Onboarding", "Dashboard", "Core Workflow", "Saved Outputs", "Settings", "Billing"],
        screens: [
          { name: "Login", purpose: "Authenticate users", components: ["Email login", "Google login"], actions: ["Sign in"], dataRequired: ["email"] },
          { name: "Dashboard", purpose: "Show saved work and next action", components: ["Summary", "Recent outputs", "CTA"], actions: ["Start workflow", "Open saved item"], dataRequired: ["user", "outputs"] },
          { name: "Core Workflow", purpose: blueprint.mvpGoal, components: ["Input form", "Generate button", "AI result panel"], actions: ["Generate", "Save", "Edit"], dataRequired: ["profile", "prompt context"] },
          { name: "Billing", purpose: "Support subscription model", components: ["Plan cards", "Checkout CTA"], actions: ["Select plan"], dataRequired: ["plan", "customer"] }
        ]
      },
      database: {
        entities: [
          { name: "users", fields: ["id", "name", "email", "created_at"], relationships: ["has many projects"], indexes: ["email unique"] },
          { name: "projects", fields: ["id", "user_id", "name", "status"], relationships: ["belongs to user", "has many outputs"], indexes: ["user_id"] },
          { name: "outputs", fields: ["id", "project_id", "content_json", "created_at"], relationships: ["belongs to project"], indexes: ["project_id"] },
          { name: "subscriptions", fields: ["id", "user_id", "plan", "status"], relationships: ["belongs to user"], indexes: ["user_id", "status"] }
        ],
        requiredTables: ["users", "projects", "outputs", "subscriptions"]
      },
      apis: {
        endpoints: [
          { method: "POST", path: "/auth/login", purpose: "Authenticate user", request: { email: "string" }, response: { token: "string" }, validationRules: ["valid email"], errorResponses: ["401 invalid credentials"] },
          { method: "GET", path: "/projects", purpose: "List user projects", request: {}, response: { projects: [] }, validationRules: ["JWT required"], errorResponses: ["401 unauthorized"] },
          { method: "POST", path: "/workflow/generate", purpose: "Run core AI workflow", request: { input: "object" }, response: { output: "object" }, validationRules: ["input required"], errorResponses: ["400 invalid input"] }
        ]
      },
      architecture: {
        frontend: "Next.js app with dashboard, workflow, billing, and saved output screens.",
        backend: "NestJS REST API with service modules for auth, workflow, outputs, billing, and analytics.",
        database: "PostgreSQL with Prisma ORM.",
        authentication: "JWT session auth with optional Google login.",
        storage: "Database JSON storage for AI outputs; object storage only if files are added.",
        caching: "Cache repeated AI outputs and dashboard summaries.",
        deployment: "Vercel frontend, Railway backend, Neon PostgreSQL.",
        scalability: "Queue expensive AI jobs and add rate limiting before public launch.",
        estimatedCost: "₹1,000-₹5,000/month during MVP depending on AI usage.",
        complexityScore: 62,
        buildTimeEstimate: "4-6 weeks for MVP",
        recommendedStack: ["Next.js", "NestJS", "PostgreSQL", "Prisma", "TailwindCSS", "Gemini/OpenRouter"]
      },
      sprints: {
        sprints: [1, 2, 3, 4].map((sprint) => ({
          sprint,
          goals: sprint === 1 ? ["Lock requirements", "Build auth and data model"] : [`Deliver sprint ${sprint} MVP scope`],
          tasks: sprint === 1 ? ["Create project schema", "Build login", "Implement dashboard shell"] : ["Build core workflow", "Persist outputs", "Test with users"],
          dependencies: sprint === 1 ? [] : [`Sprint ${sprint - 1}`],
          estimatedHours: sprint === 1 ? 28 : 32,
          priority: sprint < 3 ? "High" : "Medium",
          developerNotes: "Stay aligned to the approved blueprint. Do not expand scope without founder approval."
        }))
      }
    };

    return this.schemaFor(type).parse(artifacts[type]);
  }
}
