import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import {
  BuildArtifactType,
  backendArchitectureSchema,
  buildModulesSchema,
  buildProgressSchema,
  changeImpactSchema,
  codexPromptsSchema,
  databaseMigrationPlanSchema,
  dependencyGraphSchema,
  developmentTasksSchema,
  frontendArchitectureSchema,
  repositoryStructureSchema
} from "@aivs/shared";
import { PrismaService } from "../prisma/prisma.service";
import { BuildReadinessService } from "./build-readiness.service";

type BuildContext = Awaited<ReturnType<BuildService["buildContext"]>>;

@Injectable()
export class BuildService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly readinessService: BuildReadinessService
  ) {}

  async workspace(userId: string, opportunityId: string) {
    await this.requireOpportunity(userId, opportunityId);
    const readiness = await this.readinessService.validate(opportunityId);
    const knowledgeBase = await this.knowledgeBase(opportunityId);
    const workspace = await this.prisma.buildWorkspace.upsert({
      where: { opportunityId },
      update: { knowledgeBase: knowledgeBase as never },
      create: { opportunityId, knowledgeBase: knowledgeBase as never }
    });
    const [
      repository,
      frontend,
      backend,
      databaseMigration,
      modules,
      tasks,
      prompts,
      dependencyGraph,
      progress,
      promptVersions
    ] = await Promise.all([
      this.prisma.repositoryStructure.findUnique({ where: { opportunityId } }),
      this.prisma.frontendArchitecture.findUnique({ where: { opportunityId } }),
      this.prisma.backendArchitecture.findUnique({ where: { opportunityId } }),
      this.prisma.databaseMigrationPlan.findUnique({ where: { opportunityId } }),
      this.prisma.buildModule.findMany({ where: { opportunityId }, include: { tasks: true, prompts: true }, orderBy: { createdAt: "asc" } }),
      this.prisma.developmentTask.findMany({ where: { opportunityId }, orderBy: [{ status: "asc" }, { createdAt: "asc" }] }),
      this.prisma.codexPrompt.findMany({ where: { opportunityId }, orderBy: { createdAt: "asc" } }),
      this.prisma.dependencyGraph.findUnique({ where: { opportunityId } }),
      this.prisma.buildProgress.findUnique({ where: { opportunityId } }),
      this.prisma.promptVersion.findMany({ where: { opportunityId }, orderBy: { createdAt: "desc" }, take: 25 })
    ]);

    return {
      workspace,
      readiness,
      artifacts: { repository, frontend, backend, databaseMigration, modules, tasks, prompts, dependencyGraph, progress },
      promptVersions
    };
  }

  async readiness(userId: string, opportunityId: string) {
    await this.requireOpportunity(userId, opportunityId);
    return this.readinessService.validate(opportunityId);
  }

  async generate(userId: string, opportunityId: string, type: BuildArtifactType) {
    await this.requireOpportunity(userId, opportunityId);
    if (type !== "knowledgeBase" && type !== "progress") await this.requireReady(opportunityId);

    const context = await this.buildContext(opportunityId);
    switch (type) {
      case "repository":
        return { type, artifact: await this.saveRepository(opportunityId, this.repository(context)) };
      case "frontend":
        return { type, artifact: await this.saveFrontend(opportunityId, this.frontend(context)) };
      case "backend":
        return { type, artifact: await this.saveBackend(opportunityId, this.backend(context)) };
      case "databaseMigration":
        return { type, artifact: await this.saveDatabaseMigration(opportunityId, this.databaseMigration(context)) };
      case "modules":
        return { type, artifact: await this.saveModules(opportunityId, this.modules(context)) };
      case "tasks":
        return { type, artifact: await this.saveTasks(opportunityId, this.tasks(context)) };
      case "prompts":
        return { type, artifact: await this.savePrompts(opportunityId, this.prompts(context)) };
      case "dependencyGraph":
        return { type, artifact: await this.saveDependencyGraph(opportunityId, this.dependencyGraph(context)) };
      case "knowledgeBase":
        return { type, artifact: await this.refreshKnowledgeBase(opportunityId) };
      case "progress":
        return { type, artifact: await this.saveProgress(opportunityId) };
    }
  }

  async generateAll(userId: string, opportunityId: string) {
    await this.requireOpportunity(userId, opportunityId);
    await this.requireReady(opportunityId);
    const generated = [];
    for (const type of ["knowledgeBase", "repository", "frontend", "backend", "databaseMigration", "modules", "tasks", "prompts", "dependencyGraph", "progress"] as BuildArtifactType[]) {
      generated.push(await this.generate(userId, opportunityId, type));
    }
    return { generated, workspace: await this.workspace(userId, opportunityId) };
  }

  async impact(userId: string, opportunityId: string, changes: Record<string, unknown>) {
    await this.requireOpportunity(userId, opportunityId);
    const context = await this.buildContext(opportunityId);
    const keys = Object.keys(changes).map((key) => key.toLowerCase());
    const screens = this.screenNames(context);
    const apis = this.apiPaths(context);
    const tables = this.tableNames(context);
    const modules = this.defaultModuleNames(context);

    const result = {
      affectedScreens: keys.some((key) => key.includes("pricing") || key.includes("revenue")) ? screens.filter((screen) => /billing|pricing/i.test(screen)) : [],
      affectedApis: keys.some((key) => key.includes("api") || key.includes("workflow") || key.includes("feature")) ? apis : [],
      affectedDatabaseTables: keys.some((key) => key.includes("database") || key.includes("schema") || key.includes("pricing")) ? tables : [],
      affectedTasks: keys.map((key) => `Review ${key} across Phase 5 implementation tasks`),
      affectedModules: keys.length ? modules.filter((name) => keys.some((key) => name.toLowerCase().includes(key)) || /Core|Billing|Dashboard/.test(name)) : []
    };
    return changeImpactSchema.parse(result);
  }

  async updatePrompt(userId: string, opportunityId: string, promptId: string, content: Record<string, unknown>, title?: string) {
    await this.requireOpportunity(userId, opportunityId);
    const existing = await this.prisma.codexPrompt.findFirst({ where: { id: promptId, opportunityId } });
    if (!existing) throw new NotFoundException("Codex prompt not found");

    const nextTitle = title ?? existing.title;
    const prompt = await this.prisma.codexPrompt.update({
      where: { id: promptId },
      data: { title: nextTitle, contentJson: content as never }
    });
    const version = await this.prisma.promptVersion.create({
      data: { opportunityId, promptId, title: nextTitle, snapshot: content as never }
    });
    await this.saveProgress(opportunityId);
    return { prompt, version };
  }

  async promptVersions(userId: string, opportunityId: string, promptId?: string) {
    await this.requireOpportunity(userId, opportunityId);
    return this.prisma.promptVersion.findMany({
      where: { opportunityId, ...(promptId ? { promptId } : {}) },
      orderBy: { createdAt: "desc" }
    });
  }

  private async requireOpportunity(userId: string, opportunityId: string) {
    const opportunity = await this.prisma.opportunity.findFirst({ where: { id: opportunityId, userId } });
    if (!opportunity) throw new NotFoundException("Opportunity not found");
    return opportunity;
  }

  private async requireReady(opportunityId: string) {
    const readiness = await this.readinessService.validate(opportunityId);
    if (!readiness.ready) throw new BadRequestException({ message: "Build Not Ready", missingSections: readiness.missingSections });
  }

  private async buildContext(opportunityId: string) {
    const [
      opportunity,
      blueprint,
      prd,
      stories,
      screens,
      database,
      apis,
      architecture,
      sprints,
      repository,
      frontend,
      backend,
      databaseMigration,
      modules,
      tasks,
      prompts,
      dependencyGraph
    ] = await Promise.all([
      this.prisma.opportunity.findUnique({ where: { id: opportunityId }, include: { user: true } }),
      this.prisma.startupBlueprint.findUnique({ where: { opportunityId } }),
      this.prisma.pRD.findUnique({ where: { opportunityId } }),
      this.prisma.userStory.findUnique({ where: { opportunityId } }),
      this.prisma.screenPlan.findUnique({ where: { opportunityId } }),
      this.prisma.databaseSchema.findUnique({ where: { opportunityId } }),
      this.prisma.apiDesign.findUnique({ where: { opportunityId } }),
      this.prisma.architecturePlan.findUnique({ where: { opportunityId } }),
      this.prisma.sprintPlan.findUnique({ where: { opportunityId } }),
      this.prisma.repositoryStructure.findUnique({ where: { opportunityId } }),
      this.prisma.frontendArchitecture.findUnique({ where: { opportunityId } }),
      this.prisma.backendArchitecture.findUnique({ where: { opportunityId } }),
      this.prisma.databaseMigrationPlan.findUnique({ where: { opportunityId } }),
      this.prisma.buildModule.findMany({ where: { opportunityId } }),
      this.prisma.developmentTask.findMany({ where: { opportunityId } }),
      this.prisma.codexPrompt.findMany({ where: { opportunityId } }),
      this.prisma.dependencyGraph.findUnique({ where: { opportunityId } })
    ]);

    return { opportunity, blueprint, prd, stories, screens, database, apis, architecture, sprints, repository, frontend, backend, databaseMigration, modules, tasks, prompts, dependencyGraph };
  }

  private async knowledgeBase(opportunityId: string) {
    const context = await this.buildContext(opportunityId);
    return {
      opportunity: context.opportunity,
      approvedBlueprint: context.blueprint?.approvedBlueprint ?? context.blueprint?.summaryJson ?? null,
      phase4: {
        prd: context.prd?.contentJson ?? null,
        stories: context.stories?.contentJson ?? null,
        screens: context.screens?.contentJson ?? null,
        database: context.database?.contentJson ?? null,
        apis: context.apis?.contentJson ?? null,
        architecture: context.architecture?.contentJson ?? null,
        sprints: context.sprints?.contentJson ?? null
      },
      phase5: {
        repository: context.repository?.contentJson ?? null,
        frontend: context.frontend?.contentJson ?? null,
        backend: context.backend?.contentJson ?? null,
        databaseMigration: context.databaseMigration?.contentJson ?? null,
        modules: context.modules.map((item) => item.contentJson),
        tasks: context.tasks.map((item) => item.contentJson),
        prompts: context.prompts.map((item) => item.contentJson),
        dependencyGraph: context.dependencyGraph?.contentJson ?? null
      }
    };
  }

  private async refreshKnowledgeBase(opportunityId: string) {
    const knowledgeBase = await this.knowledgeBase(opportunityId);
    return this.prisma.buildWorkspace.upsert({
      where: { opportunityId },
      update: { knowledgeBase: knowledgeBase as never },
      create: { opportunityId, knowledgeBase: knowledgeBase as never }
    });
  }

  private repository(context: BuildContext) {
    const appName = this.slug(context.opportunity?.idea ?? "startup");
    return repositoryStructureSchema.parse({
      root: appName,
      directories: [
        { path: "apps/web/app", purpose: "Next.js 15 route groups, pages, and layouts for the MVP product." },
        { path: "apps/web/components", purpose: "Reusable UI components, feature panels, tables, forms, and empty states." },
        { path: "apps/web/services", purpose: "Typed API clients and request helpers." },
        { path: "apps/api/src", purpose: "NestJS modules, controllers, services, DTOs, validators, and domain logic." },
        { path: "apps/api/prisma", purpose: "Prisma schema and migration history." },
        { path: "packages/shared", purpose: "Shared TypeScript types, Zod contracts, and cross-app constants." },
        { path: "docs", purpose: "Architecture notes, deployment runbooks, and product decisions." }
      ],
      files: [
        { path: "apps/web/app/dashboard/page.tsx", purpose: "Authenticated dashboard entry point." },
        { path: "apps/web/app/workflow/page.tsx", purpose: "Primary MVP workflow screen." },
        { path: "apps/api/src/auth/auth.module.ts", purpose: "Authentication module." },
        { path: "apps/api/src/workflow/workflow.module.ts", purpose: "Core business workflow module." },
        { path: "apps/api/src/billing/billing.module.ts", purpose: "Pricing and subscription module." },
        { path: "packages/shared/src/index.ts", purpose: "Zod schemas shared by web and API." }
      ],
      conventions: [
        "Feature-first modules on the backend.",
        "Typed API boundaries with shared Zod validation.",
        "No generated application code from Phase 5 artifacts.",
        "Every module ships with tasks, acceptance criteria, and Codex prompts before implementation."
      ]
    });
  }

  private frontend(context: BuildContext) {
    const screens = this.screenNames(context);
    return frontendArchitectureSchema.parse({
      pages: screens,
      layouts: ["Authenticated dashboard shell", "Public auth layout", "Workflow result layout"],
      routes: screens.map((screen) => `/${this.slug(screen)}`),
      components: screens.flatMap((screen) => [
        { name: `${screen}View`, purpose: `Main UI for ${screen}.`, dependsOn: ["AppShell", "ApiClient"] },
        { name: `${screen}EmptyState`, purpose: `Empty and loading state for ${screen}.`, dependsOn: [] }
      ]),
      hooks: ["useCurrentUser", "useWorkflow", "useSavedOutputs", "useBillingPlan"],
      stores: ["useProductStore", "useSessionStore"],
      forms: ["Onboarding form", "Core workflow input form", "Billing plan selector"],
      tables: ["Saved outputs table", "Activity log table"],
      charts: ["Usage trend chart", "Conversion funnel chart"]
    });
  }

  private backend(context: BuildContext) {
    const apiPaths = this.apiPaths(context);
    return backendArchitectureSchema.parse({
      modules: this.defaultModuleNames(context).map((name) => ({
        name,
        controllers: [`${name.replace(/\s+/g, "")}Controller`],
        services: [`${name.replace(/\s+/g, "")}Service`],
        dtos: [`Create${name.replace(/\s+/g, "")}Dto`, `Update${name.replace(/\s+/g, "")}Dto`],
        repositories: [`${name.replace(/\s+/g, "")}Repository`],
        validators: [`${name.replace(/\s+/g, "")}Schema`],
        events: apiPaths.length ? [`${name}:completed`] : []
      }))
    });
  }

  private databaseMigration(context: BuildContext) {
    const tables = this.tableNames(context);
    const models = tables.map((table) => {
      const model = this.pascal(table);
      return `model ${model} {\n  id String @id @default(cuid())\n  createdAt DateTime @default(now())\n  updatedAt DateTime @updatedAt\n}`;
    });
    return databaseMigrationPlanSchema.parse({
      prismaSchema: models.join("\n\n"),
      migrations: tables.map((table) => `Create ${table} table with id, owner relation where required, JSON payload fields, timestamps, and status columns.`),
      indexes: tables.flatMap((table) => [`${table}.id`, table.includes("user") ? `${table}.email unique` : `${table}.user_id`]),
      relationships: ["User owns projects/workspaces", "Projects contain workflow outputs", "Subscriptions belong to users"],
      validationRules: ["All create/update DTOs use Zod validation", "Foreign keys cascade on owner deletion", "JSON payloads are validated before persistence"]
    });
  }

  private modules(context: BuildContext) {
    const tables = this.tableNames(context);
    const apis = this.apiPaths(context);
    const screens = this.screenNames(context);
    const modules = this.defaultModuleNames(context).map((name, index) => ({
      name,
      description: `${name} implementation plan for ${context.opportunity?.idea ?? "the approved MVP"}.`,
      dependencies: index === 0 ? [] : [this.defaultModuleNames(context)[Math.max(0, index - 1)]],
      requiredApis: apis.slice(index, index + 2),
      requiredDatabaseTables: tables.slice(index, index + 2),
      requiredUiComponents: screens.slice(index, index + 2).map((screen) => `${screen}View`),
      acceptanceCriteria: [
        `${name} follows approved PRD scope.`,
        `${name} has typed DTOs and shared validation.`,
        `${name} includes loading, empty, success, and error states where user-facing.`
      ],
      complexityScore: Math.min(90, 45 + index * 8),
      estimatedHours: 10 + index * 4
    }));
    return buildModulesSchema.parse({ modules });
  }

  private tasks(context: BuildContext) {
    const modules = this.modules(context).modules;
    const tasks = modules.flatMap((module) => [
      {
        moduleName: module.name,
        task: `Design ${module.name} contracts and data flow`,
        files: ["packages/shared/src/index.ts", `apps/api/src/${this.slug(module.name)}/${this.slug(module.name)}.dto.ts`],
        acceptanceCriteria: ["Shared schemas compile", "Invalid payloads return 400", "Contracts match Phase 4 API design"],
        dependencies: module.dependencies,
        priority: "High" as const,
        estimatedHours: 3
      },
      {
        moduleName: module.name,
        task: `Implement ${module.name} backend service plan`,
        files: [`apps/api/src/${this.slug(module.name)}/${this.slug(module.name)}.service.ts`, `apps/api/src/${this.slug(module.name)}/${this.slug(module.name)}.controller.ts`],
        acceptanceCriteria: ["All listed endpoints are covered", "Ownership checks are enforced", "Happy-path and failure-path tests exist"],
        dependencies: module.dependencies,
        priority: "High" as const,
        estimatedHours: module.estimatedHours
      },
      {
        moduleName: module.name,
        task: `Build ${module.name} UI surface`,
        files: [`apps/web/app/${this.slug(module.name)}/page.tsx`, `apps/web/components/${this.slug(module.name)}.tsx`],
        acceptanceCriteria: ["Responsive mobile and desktop layouts", "No overlapping text or controls", "API states are visible"],
        dependencies: module.dependencies,
        priority: "Medium" as const,
        estimatedHours: Math.max(4, Math.round(module.estimatedHours / 2))
      }
    ]);
    return developmentTasksSchema.parse({ tasks });
  }

  private prompts(context: BuildContext) {
    const tasks = this.tasks(context).tasks;
    const prompts = this.modules(context).modules.map((module) => ({
      moduleName: module.name,
      title: `Build ${module.name}`,
      prompt: [
        `Implement the ${module.name} module for ${context.opportunity?.idea ?? "this MVP"}.`,
        "Use the approved Phase 4 blueprint, PRD, API design, database schema, and sprint plan as source of truth.",
        "Do not expand scope. Deliver only the files listed in the module tasks.",
        `Module dependencies: ${module.dependencies.join(", ") || "none"}.`,
        `Acceptance criteria: ${module.acceptanceCriteria.join(" | ")}.`
      ].join("\n"),
      files: tasks.filter((task) => task.moduleName === module.name).flatMap((task) => task.files),
      testingRequirements: ["Run TypeScript checks", "Run affected unit/integration tests", "Verify main browser flow if frontend changes"],
      acceptanceCriteria: module.acceptanceCriteria
    }));
    return codexPromptsSchema.parse({ prompts });
  }

  private dependencyGraph(context: BuildContext) {
    const names = this.defaultModuleNames(context);
    return dependencyGraphSchema.parse({
      nodes: names,
      edges: names.slice(1).map((name, index) => ({ from: names[index], to: name, reason: `${name} depends on contracts and data from ${names[index]}.` })),
      generationOrder: names
    });
  }

  private async saveProgress(opportunityId: string) {
    const context = await this.buildContext(opportunityId);
    const progress = buildProgressSchema.parse({
      blueprint: context.blueprint?.locked ? 100 : 40,
      frontend: context.frontend ? 70 : 0,
      backend: context.backend ? 70 : 0,
      database: context.databaseMigration ? 70 : 0,
      devops: context.dependencyGraph && context.repository ? 60 : 0,
      overall: Math.round(([context.blueprint?.locked ? 100 : 40, context.frontend ? 70 : 0, context.backend ? 70 : 0, context.databaseMigration ? 70 : 0, context.dependencyGraph && context.repository ? 60 : 0] as number[]).reduce((sum, value) => sum + value, 0) / 5)
    });
    return this.prisma.buildProgress.upsert({
      where: { opportunityId },
      update: { contentJson: progress as never },
      create: { opportunityId, contentJson: progress as never }
    });
  }

  private saveRepository(opportunityId: string, artifact: unknown) {
    return this.prisma.repositoryStructure.upsert({
      where: { opportunityId },
      update: { contentJson: artifact as never },
      create: { opportunityId, contentJson: artifact as never }
    });
  }

  private saveFrontend(opportunityId: string, artifact: unknown) {
    return this.prisma.frontendArchitecture.upsert({
      where: { opportunityId },
      update: { contentJson: artifact as never },
      create: { opportunityId, contentJson: artifact as never }
    });
  }

  private saveBackend(opportunityId: string, artifact: unknown) {
    return this.prisma.backendArchitecture.upsert({
      where: { opportunityId },
      update: { contentJson: artifact as never },
      create: { opportunityId, contentJson: artifact as never }
    });
  }

  private saveDatabaseMigration(opportunityId: string, artifact: unknown) {
    return this.prisma.databaseMigrationPlan.upsert({
      where: { opportunityId },
      update: { contentJson: artifact as never },
      create: { opportunityId, contentJson: artifact as never }
    });
  }

  private async saveModules(opportunityId: string, artifact: ReturnType<BuildService["modules"]>) {
    const saved = [];
    for (const module of artifact.modules) {
      saved.push(await this.prisma.buildModule.upsert({
        where: { opportunityId_name: { opportunityId, name: module.name } },
        update: { contentJson: module as never },
        create: { opportunityId, name: module.name, contentJson: module as never }
      }));
    }
    return saved;
  }

  private async saveTasks(opportunityId: string, artifact: ReturnType<BuildService["tasks"]>) {
    await this.saveModules(opportunityId, this.modules(await this.buildContext(opportunityId)));
    await this.prisma.developmentTask.deleteMany({ where: { opportunityId } });
    const modules = await this.prisma.buildModule.findMany({ where: { opportunityId } });
    const records = [];
    for (const task of artifact.tasks) {
      const module = modules.find((item) => item.name === task.moduleName);
      records.push(await this.prisma.developmentTask.create({
        data: {
          opportunityId,
          moduleId: module?.id,
          title: task.task,
          contentJson: task as never
        }
      }));
    }
    return records;
  }

  private async savePrompts(opportunityId: string, artifact: ReturnType<BuildService["prompts"]>) {
    await this.saveModules(opportunityId, this.modules(await this.buildContext(opportunityId)));
    const modules = await this.prisma.buildModule.findMany({ where: { opportunityId } });
    const records = [];
    for (const prompt of artifact.prompts) {
      const module = modules.find((item) => item.name === prompt.moduleName);
      const saved = await this.prisma.codexPrompt.create({
        data: {
          opportunityId,
          moduleId: module?.id,
          title: prompt.title,
          contentJson: prompt as never
        }
      });
      await this.prisma.promptVersion.create({
        data: { opportunityId, promptId: saved.id, title: prompt.title, snapshot: prompt as never }
      });
      records.push(saved);
    }
    return records;
  }

  private saveDependencyGraph(opportunityId: string, artifact: unknown) {
    return this.prisma.dependencyGraph.upsert({
      where: { opportunityId },
      update: { contentJson: artifact as never },
      create: { opportunityId, contentJson: artifact as never }
    });
  }

  private screenNames(context: BuildContext) {
    const content = context.screens?.contentJson as { sitemap?: string[]; screens?: Array<{ name?: string }> } | undefined;
    return (content?.screens?.map((screen) => screen.name).filter(Boolean) as string[] | undefined) || content?.sitemap || ["Login", "Dashboard", "Core Workflow", "Saved Outputs", "Billing"];
  }

  private apiPaths(context: BuildContext) {
    const content = context.apis?.contentJson as { endpoints?: Array<{ method?: string; path?: string }> } | undefined;
    return content?.endpoints?.map((endpoint) => `${endpoint.method ?? "GET"} ${endpoint.path ?? "/"}`) ?? ["POST /auth/login", "GET /dashboard", "POST /workflow/generate"];
  }

  private tableNames(context: BuildContext) {
    const content = context.database?.contentJson as { requiredTables?: string[]; entities?: Array<{ name?: string }> } | undefined;
    return content?.requiredTables ?? ((content?.entities?.map((entity) => entity.name).filter(Boolean) as string[] | undefined) || ["users", "projects", "outputs", "subscriptions"]);
  }

  private defaultModuleNames(context: BuildContext) {
    const screens = this.screenNames(context);
    return ["Auth", "Dashboard", "Core Workflow", "Saved Outputs", "Billing", "Analytics"].filter((name) => name === "Core Workflow" || name === "Auth" || screens.some((screen) => screen.toLowerCase().includes(name.toLowerCase().split(" ")[0])));
  }

  private slug(value: string) {
    return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || "module";
  }

  private pascal(value: string) {
    return this.slug(value).split("-").map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join("");
  }
}
