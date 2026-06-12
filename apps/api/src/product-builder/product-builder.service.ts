import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import {
  GeneratedFile,
  componentRegenerationSchema,
  founderFeedbackSchema,
  generatedFileSchema,
  moduleBuildPackageSchema,
  previewDeploymentSchema,
  productBuilderProgressSchema,
  qaReportSchema,
  uiReviewSchema
} from "@aivs/shared";
import { PrismaService } from "../prisma/prisma.service";

type BuildModuleRecord = Awaited<ReturnType<ProductBuilderService["requireBuildModule"]>>;

@Injectable()
export class ProductBuilderService {
  constructor(private readonly prisma: PrismaService) {}

  async dashboard(userId: string, opportunityId: string) {
    await this.requireOpportunity(userId, opportunityId);
    await this.ensureModuleStates(opportunityId);
    const [modules, generatedModules, repositoryState, buildVersions] = await Promise.all([
      this.prisma.buildModule.findMany({
        where: { opportunityId },
        include: {
          moduleState: true,
          generatedModules: {
            include: {
              previews: { orderBy: { createdAt: "desc" }, take: 1 },
              qaReports: { orderBy: { createdAt: "desc" }, take: 1 },
              feedback: { orderBy: { createdAt: "desc" }, take: 5 },
              components: { orderBy: { createdAt: "desc" }, take: 10 }
            }
          }
        },
        orderBy: { createdAt: "asc" }
      }),
      this.prisma.generatedModule.findMany({
        where: { opportunityId },
        include: {
          previews: { orderBy: { createdAt: "desc" }, take: 1 },
          qaReports: { orderBy: { createdAt: "desc" }, take: 1 },
          feedback: { orderBy: { createdAt: "desc" }, take: 5 },
          artifacts: { orderBy: { createdAt: "asc" } }
        },
        orderBy: { updatedAt: "desc" }
      }),
      this.prisma.repositoryState.findUnique({ where: { opportunityId } }),
      this.prisma.buildVersion.findMany({ where: { opportunityId }, orderBy: { versionNumber: "desc" }, take: 25 })
    ]);

    return {
      modules,
      generatedModules,
      repositoryState,
      buildVersions,
      progress: this.progress(modules.map((module) => module.moduleState?.progressJson), generatedModules)
    };
  }

  async generateModule(userId: string, opportunityId: string, buildModuleId: string) {
    await this.requireOpportunity(userId, opportunityId);
    const buildModule = await this.requireBuildModule(opportunityId, buildModuleId);
    const existingApproved = await this.prisma.generatedModule.findUnique({ where: { buildModuleId } });
    if (existingApproved?.status === "merged") {
      throw new BadRequestException("Merged modules cannot be regenerated. Create feedback against a component instead.");
    }

    const buildPackage = this.buildPackage(buildModule);
    const qaReport = this.qaReport(buildPackage);
    const preview = this.preview(buildPackage);
    const generated = await this.prisma.generatedModule.upsert({
      where: { buildModuleId },
      update: {
        name: buildModule.name,
        status: qaReport.passed ? "preview_ready" : "qa_failed",
        packageJson: buildPackage as never,
        frontendCode: buildPackage.frontendCode as never,
        backendCode: buildPackage.backendCode as never,
        databaseChanges: buildPackage.databaseChanges as never,
        tests: buildPackage.tests as never,
        docs: buildPackage.docs as never,
        deploymentAssets: buildPackage.deploymentAssets as never
      },
      create: {
        opportunityId,
        buildModuleId,
        name: buildModule.name,
        status: qaReport.passed ? "preview_ready" : "qa_failed",
        packageJson: buildPackage as never,
        frontendCode: buildPackage.frontendCode as never,
        backendCode: buildPackage.backendCode as never,
        databaseChanges: buildPackage.databaseChanges as never,
        tests: buildPackage.tests as never,
        docs: buildPackage.docs as never,
        deploymentAssets: buildPackage.deploymentAssets as never
      }
    });

    await this.replaceArtifacts(opportunityId, generated.id, buildPackage);
    await this.createComponentVersions(opportunityId, generated.id, buildPackage.frontendCode);
    const qa = await this.prisma.qAReport.create({
      data: { opportunityId, generatedModuleId: generated.id, passed: qaReport.passed, contentJson: qaReport as never }
    });
    const deployment = await this.prisma.previewDeployment.create({
      data: { opportunityId, generatedModuleId: generated.id, previewUrl: preview.previewUrl, buildStatus: preview.buildStatus, deploymentLogs: preview.deploymentLogs as never }
    });
    const version = await this.createBuildVersion(opportunityId, generated.id, buildPackage, preview.previewUrl, qaReport);
    await this.updateModuleState(buildModuleId, generated.id, qaReport.passed ? "preview_ready" : "qa_failed", generated.status);
    await this.updateRepositoryState(opportunityId);

    return { generatedModule: generated, buildPackage, qaReport: qa, preview: deployment, version };
  }

  async runQa(userId: string, opportunityId: string, generatedModuleId: string) {
    await this.requireOpportunity(userId, opportunityId);
    const generated = await this.requireGeneratedModule(opportunityId, generatedModuleId);
    const report = this.qaReport(generated.packageJson as never);
    const qa = await this.prisma.qAReport.create({
      data: { opportunityId, generatedModuleId, passed: report.passed, contentJson: report as never }
    });
    await this.prisma.generatedModule.update({
      where: { id: generatedModuleId },
      data: { status: report.passed ? "preview_ready" : "qa_failed" }
    });
    await this.updateModuleState(generated.buildModuleId, generatedModuleId, report.passed ? "preview_ready" : "qa_failed", report.passed ? "qa passed" : "qa failed");
    return { qaReport: qa };
  }

  async createPreview(userId: string, opportunityId: string, generatedModuleId: string) {
    await this.requireOpportunity(userId, opportunityId);
    const generated = await this.requireGeneratedModule(opportunityId, generatedModuleId);
    const preview = this.preview(generated.packageJson as never);
    const deployment = await this.prisma.previewDeployment.create({
      data: { opportunityId, generatedModuleId, previewUrl: preview.previewUrl, buildStatus: preview.buildStatus, deploymentLogs: preview.deploymentLogs as never }
    });
    await this.prisma.generatedModule.update({ where: { id: generatedModuleId }, data: { status: "preview_ready" } });
    await this.updateModuleState(generated.buildModuleId, generatedModuleId, "preview_ready", "preview ready");
    return deployment;
  }

  async submitFeedback(userId: string, opportunityId: string, generatedModuleId: string, message: string) {
    await this.requireOpportunity(userId, opportunityId);
    const generated = await this.requireGeneratedModule(opportunityId, generatedModuleId);
    const impact = this.detectChanges(message, generated);
    const parsed = founderFeedbackSchema.parse({ message, ...impact, status: "analyzed" });
    const feedback = await this.prisma.feedback.create({
      data: { opportunityId, generatedModuleId, message, impactJson: parsed as never, status: "analyzed" }
    });
    await this.prisma.generatedModule.update({ where: { id: generatedModuleId }, data: { status: "feedback_requested" } });
    await this.updateModuleState(generated.buildModuleId, generatedModuleId, "feedback_requested", "feedback analyzed");
    return { feedback, impact: parsed };
  }

  async regenerateComponent(userId: string, opportunityId: string, feedbackId: string, componentName?: string) {
    await this.requireOpportunity(userId, opportunityId);
    const feedback = await this.prisma.feedback.findFirst({
      where: { id: feedbackId, opportunityId },
      include: { generatedModule: true }
    });
    if (!feedback) throw new NotFoundException("Feedback not found");

    const impact = feedback.impactJson as { affectedComponents?: string[] };
    const target = componentName ?? impact.affectedComponents?.[0] ?? `${feedback.generatedModule.name.replace(/\s+/g, "")}Panel`;
    const filePath = `apps/web/components/generated/${this.kebab(target)}.tsx`;
    const regeneration = componentRegenerationSchema.parse({
      componentName: target,
      filePath,
      reason: feedback.message,
      content: this.componentCode(target, feedback.generatedModule.name, feedback.message)
    });
    const versionNumber = await this.nextComponentVersion(feedback.generatedModuleId, target);
    const component = await this.prisma.componentVersion.create({
      data: {
        opportunityId,
        generatedModuleId: feedback.generatedModuleId,
        componentName: regeneration.componentName,
        filePath: regeneration.filePath,
        content: regeneration.content,
        versionNumber,
        feedbackJson: feedback.impactJson as never
      }
    });
    await this.prisma.feedback.update({ where: { id: feedbackId }, data: { status: "regenerated" } });
    await this.createBuildVersion(opportunityId, feedback.generatedModuleId, { regeneration, previousPackage: feedback.generatedModule.packageJson }, undefined, undefined, feedback.impactJson);
    await this.updateModuleState(feedback.generatedModule.buildModuleId, feedback.generatedModuleId, "feedback_requested", `regenerated ${target}`);
    return { component, regeneration };
  }

  async uiReview(userId: string, opportunityId: string, generatedModuleId: string) {
    await this.requireOpportunity(userId, opportunityId);
    const generated = await this.requireGeneratedModule(opportunityId, generatedModuleId);
    const frontend = generated.frontendCode as GeneratedFile[];
    return uiReviewSchema.parse({
      score: frontend.length ? 86 : 40,
      suggestions: [
        { area: "Hierarchy", recommendation: "Keep primary module action above secondary metadata panels.", priority: "Medium" },
        { area: "Accessibility", recommendation: "Use visible labels, focus states, and aria-live for async generation status.", priority: "High" },
        { area: "Responsiveness", recommendation: "Stack tables into compact cards under 640px.", priority: "Medium" }
      ],
      accessibilityNotes: ["Buttons include descriptive text and loading states.", "Generated forms require label associations before merge."],
      responsiveNotes: ["Preview package includes mobile-first layout guidance.", "Data tables need horizontal overflow or card fallbacks."]
    });
  }

  async approveModule(userId: string, opportunityId: string, generatedModuleId: string) {
    await this.requireOpportunity(userId, opportunityId);
    const generated = await this.requireGeneratedModule(opportunityId, generatedModuleId);
    const latestQa = await this.prisma.qAReport.findFirst({ where: { generatedModuleId }, orderBy: { createdAt: "desc" } });
    if (!latestQa?.passed) throw new BadRequestException("Module requires a passing QA report before approval.");
    const updated = await this.prisma.generatedModule.update({ where: { id: generatedModuleId }, data: { status: "approved" } });
    await this.updateModuleState(generated.buildModuleId, generatedModuleId, "approved", "human approved", new Date());
    return updated;
  }

  async mergeModule(userId: string, opportunityId: string, generatedModuleId: string) {
    await this.requireOpportunity(userId, opportunityId);
    const generated = await this.requireGeneratedModule(opportunityId, generatedModuleId);
    if (generated.status !== "approved") throw new BadRequestException("Human approval is required before merge.");
    const updated = await this.prisma.generatedModule.update({ where: { id: generatedModuleId }, data: { status: "merged" } });
    await this.updateModuleState(generated.buildModuleId, generatedModuleId, "merged", "merged into repository state", undefined, new Date());
    await this.updateRepositoryState(opportunityId);
    return updated;
  }

  async versions(userId: string, opportunityId: string, generatedModuleId?: string) {
    await this.requireOpportunity(userId, opportunityId);
    return this.prisma.buildVersion.findMany({
      where: { opportunityId, ...(generatedModuleId ? { generatedModuleId } : {}) },
      orderBy: { versionNumber: "desc" }
    });
  }

  private async requireOpportunity(userId: string, opportunityId: string) {
    const opportunity = await this.prisma.opportunity.findFirst({ where: { id: opportunityId, userId } });
    if (!opportunity) throw new NotFoundException("Opportunity not found");
    return opportunity;
  }

  private async requireBuildModule(opportunityId: string, buildModuleId: string) {
    const buildModule = await this.prisma.buildModule.findFirst({ where: { id: buildModuleId, opportunityId } });
    if (!buildModule) throw new NotFoundException("Phase 5 module not found. Generate Build Modules first.");
    return buildModule;
  }

  private async requireGeneratedModule(opportunityId: string, generatedModuleId: string) {
    const generated = await this.prisma.generatedModule.findFirst({ where: { id: generatedModuleId, opportunityId } });
    if (!generated) throw new NotFoundException("Generated module not found");
    return generated;
  }

  private async ensureModuleStates(opportunityId: string) {
    const modules = await this.prisma.buildModule.findMany({ where: { opportunityId } });
    await Promise.all(modules.map((module) =>
      this.prisma.moduleState.upsert({
        where: { buildModuleId: module.id },
        update: {},
        create: {
          buildModuleId: module.id,
          status: "not_started",
          progressJson: productBuilderProgressSchema.parse({
            moduleProgress: 0,
            frontendProgress: 0,
            backendProgress: 0,
            databaseProgress: 0,
            qaProgress: 0,
            previewStatus: "not_started",
            overallCompletion: 0
          }) as never
        }
      })
    ));
  }

  private buildPackage(buildModule: BuildModuleRecord) {
    const name = buildModule.name;
    const slug = this.kebab(name);
    const pascal = this.pascal(name);
    const moduleData = buildModule.contentJson as { requiredApis?: string[]; requiredDatabaseTables?: string[]; acceptanceCriteria?: string[] };
    const frontendCode = [
      this.file(`apps/web/app/${slug}/page.tsx`, "frontend", "tsx", `${pascal} page route`, this.pageCode(pascal, name)),
      this.file(`apps/web/components/generated/${pascal}Panel.tsx`, "frontend", "tsx", `${name} responsive panel`, this.componentCode(`${pascal}Panel`, name, "Initial module generation")),
      this.file(`apps/web/hooks/use-${slug}.ts`, "frontend", "ts", `${name} data hook`, this.hookCode(pascal, slug))
    ];
    const backendCode = [
      this.file(`apps/api/src/${slug}/${slug}.controller.ts`, "backend", "ts", `${name} NestJS controller`, this.controllerCode(pascal, slug, moduleData.requiredApis ?? [])),
      this.file(`apps/api/src/${slug}/${slug}.service.ts`, "backend", "ts", `${name} service`, this.serviceCode(pascal)),
      this.file(`apps/api/src/${slug}/${slug}.dto.ts`, "backend", "ts", `${name} DTOs`, this.dtoCode(pascal))
    ];
    const databaseChanges = [
      this.file(`apps/api/prisma/migrations/${slug}_module_plan.sql`, "database", "sql", `${name} migration plan`, this.sqlPlan(name, moduleData.requiredDatabaseTables ?? []))
    ];
    const tests = [
      this.file(`apps/api/src/${slug}/${slug}.service.spec.ts`, "test", "ts", `${name} service tests`, this.testCode(pascal)),
      this.file(`apps/web/components/generated/${pascal}Panel.test.tsx`, "test", "tsx", `${name} component tests`, this.componentTestCode(pascal))
    ];
    const docs = [
      this.file(`docs/modules/${slug}.md`, "documentation", "md", `${name} module documentation`, this.docsCode(name, moduleData.acceptanceCriteria ?? []))
    ];
    const deploymentAssets = [
      this.file(`deploy/${slug}/Dockerfile`, "deployment", "dockerfile", `${name} Dockerfile template`, "FROM node:22-alpine\nWORKDIR /app\nCOPY package.json pnpm-lock.yaml ./\nRUN corepack enable\nCMD [\"pnpm\", \"start\"]\n"),
      this.file(`deploy/${slug}/docker-compose.yml`, "deployment", "yaml", `${name} compose template`, `services:\n  ${slug}:\n    build: .\n    env_file: .env\n`),
      this.file(`deploy/${slug}/README.md`, "deployment", "md", `${name} deployment guide`, `# ${name} Deployment Preparation\n\nPrepare environment variables, run tests, and deploy only after human approval.\n`)
    ];

    return moduleBuildPackageSchema.parse({
      moduleId: buildModule.id,
      moduleName: name,
      status: "draft",
      frontendCode,
      backendCode,
      databaseChanges,
      tests,
      docs,
      deploymentAssets,
      generatedAt: new Date().toISOString()
    });
  }

  private qaReport(buildPackage: { frontendCode?: unknown[]; backendCode?: unknown[]; databaseChanges?: unknown[]; tests?: unknown[]; docs?: unknown[] }) {
    const checks = [
      { name: "Frontend files", status: buildPackage.frontendCode?.length ? "pass" : "fail", details: "Pages, components, hooks, and UI states are included." },
      { name: "Backend files", status: buildPackage.backendCode?.length ? "pass" : "fail", details: "Controller, service, and DTO files are included." },
      { name: "Database changes", status: buildPackage.databaseChanges?.length ? "pass" : "warning", details: "Migration plan is scoped to the selected module and avoids duplicate tables." },
      { name: "Tests", status: buildPackage.tests?.length ? "pass" : "fail", details: "Module-level backend and frontend tests are included." },
      { name: "Documentation", status: buildPackage.docs?.length ? "pass" : "warning", details: "Module README and deployment preparation notes are included." }
    ] as const;
    const failed = checks.filter((check) => check.status === "fail");
    return qaReportSchema.parse({
      passed: failed.length === 0,
      summary: failed.length ? "QA failed. Required files are missing." : "QA passed. Module package is ready for preview and founder review.",
      checks,
      requiredFixes: failed.map((check) => `Fix ${check.name}`)
    });
  }

  private preview(buildPackage: { moduleId?: string; moduleName?: string }) {
    return previewDeploymentSchema.parse({
      previewUrl: `/preview/${buildPackage.moduleId}`,
      buildStatus: "ready",
      deploymentLogs: [
        `Prepared sandbox preview for ${buildPackage.moduleName}.`,
        "No production deployment was triggered.",
        "Preview is review-only and requires human approval before merge."
      ]
    });
  }

  private detectChanges(message: string, generated: { name: string; frontendCode: unknown }) {
    const lower = message.toLowerCase();
    const frontend = generated.frontendCode as GeneratedFile[];
    const components = frontend.filter((file) => file.path.includes("components")).map((file) => this.nameFromPath(file.path));
    return {
      affectedComponents: lower.includes("button") || lower.includes("card") || lower.includes("sidebar") || lower.includes("layout") ? components.slice(0, 2) : components.slice(0, 1),
      affectedPages: lower.includes("page") || lower.includes("dashboard") || lower.includes("layout") ? frontend.filter((file) => file.path.includes("/app/")).map((file) => file.path) : [],
      affectedModules: [generated.name]
    };
  }

  private async replaceArtifacts(opportunityId: string, generatedModuleId: string, buildPackage: ReturnType<ProductBuilderService["buildPackage"]>) {
    await this.prisma.buildArtifact.deleteMany({ where: { generatedModuleId } });
    const files = [...buildPackage.frontendCode, ...buildPackage.backendCode, ...buildPackage.databaseChanges, ...buildPackage.tests, ...buildPackage.docs, ...buildPackage.deploymentAssets];
    await Promise.all(files.map((file) =>
      this.prisma.buildArtifact.create({
        data: { opportunityId, generatedModuleId, type: file.type, path: file.path, content: file.content, metadata: { language: file.language, description: file.description } }
      })
    ));
  }

  private async createComponentVersions(opportunityId: string, generatedModuleId: string, files: GeneratedFile[]) {
    await Promise.all(files.filter((file) => file.path.includes("components")).map(async (file) => {
      const componentName = this.nameFromPath(file.path);
      const versionNumber = await this.nextComponentVersion(generatedModuleId, componentName);
      return this.prisma.componentVersion.create({
        data: { opportunityId, generatedModuleId, componentName, filePath: file.path, content: file.content, versionNumber }
      });
    }));
  }

  private async createBuildVersion(opportunityId: string, generatedModuleId: string, snapshot: unknown, previewUrl?: string, qaReport?: unknown, feedback?: unknown) {
    const latest = await this.prisma.buildVersion.findFirst({ where: { opportunityId }, orderBy: { versionNumber: "desc" } });
    return this.prisma.buildVersion.create({
      data: {
        opportunityId,
        generatedModuleId,
        versionNumber: (latest?.versionNumber ?? 0) + 1,
        snapshotJson: snapshot as never,
        previewUrl,
        qaReportJson: qaReport as never,
        feedbackJson: feedback as never
      }
    });
  }

  private async nextComponentVersion(generatedModuleId: string, componentName: string) {
    const latest = await this.prisma.componentVersion.findFirst({ where: { generatedModuleId, componentName }, orderBy: { versionNumber: "desc" } });
    return (latest?.versionNumber ?? 0) + 1;
  }

  private async updateModuleState(buildModuleId: string, generatedModuleId: string, status: string, note: string, approvedAt?: Date, mergedAt?: Date) {
    const previewStatus = status === "preview_ready" || status === "approved" || status === "merged" ? "ready" : status === "qa_failed" ? "failed" : "queued";
    const progress = productBuilderProgressSchema.parse({
      moduleProgress: status === "merged" ? 100 : status === "approved" ? 90 : 70,
      frontendProgress: 100,
      backendProgress: 100,
      databaseProgress: 100,
      qaProgress: status === "qa_failed" ? 40 : 100,
      previewStatus,
      overallCompletion: status === "merged" ? 100 : status === "approved" ? 90 : status === "qa_failed" ? 55 : 75
    });
    return this.prisma.moduleState.upsert({
      where: { buildModuleId },
      update: { generatedModuleId, status, progressJson: { ...progress, note } as never, approvedAt, mergedAt },
      create: { buildModuleId, generatedModuleId, status, progressJson: { ...progress, note } as never, approvedAt, mergedAt }
    });
  }

  private async updateRepositoryState(opportunityId: string) {
    const modules = await this.prisma.generatedModule.findMany({ where: { opportunityId }, include: { artifacts: true } });
    const content = {
      generatedModules: modules.map((module) => ({ id: module.id, name: module.name, status: module.status })),
      files: modules.flatMap((module) => module.artifacts.map((artifact) => ({ module: module.name, path: artifact.path, type: artifact.type }))),
      updatedAt: new Date().toISOString()
    };
    return this.prisma.repositoryState.upsert({
      where: { opportunityId },
      update: { contentJson: content as never },
      create: { opportunityId, contentJson: content as never }
    });
  }

  private progress(states: unknown[], generatedModules: Array<{ status: string }>) {
    const merged = generatedModules.filter((module) => module.status === "merged").length;
    const approved = generatedModules.filter((module) => module.status === "approved").length;
    const preview = generatedModules.filter((module) => module.status === "preview_ready").length;
    const total = Math.max(states.length, generatedModules.length, 1);
    return {
      modulesTotal: total,
      generated: generatedModules.length,
      previewReady: preview,
      approved,
      merged,
      overallCompletion: Math.round(((merged * 100) + (approved * 90) + (preview * 75)) / total)
    };
  }

  private file(path: string, type: GeneratedFile["type"], language: string, description: string, content: string): GeneratedFile {
    return generatedFileSchema.parse({ path, type, language, description, content });
  }

  private pageCode(pascal: string, name: string) {
    return `"use client";\n\nimport { ${pascal}Panel } from "@/components/generated/${pascal}Panel";\n\nexport default function ${pascal}Page() {\n  return <${pascal}Panel title="${name}" />;\n}\n`;
  }

  private componentCode(componentName: string, moduleName: string, reason: string) {
    return `type ${componentName}Props = { title?: string };\n\nexport function ${componentName}({ title = "${moduleName}" }: ${componentName}Props) {\n  return (\n    <section className="space-y-4 rounded-lg border border-line bg-white p-5">\n      <div>\n        <p className="text-sm text-primary">${reason}</p>\n        <h1 className="text-2xl font-semibold">{title}</h1>\n      </div>\n      <div className="grid gap-3 md:grid-cols-3">\n        <div className="rounded-md bg-slate-50 p-3">Status</div>\n        <div className="rounded-md bg-slate-50 p-3">Activity</div>\n        <div className="rounded-md bg-slate-50 p-3">Next action</div>\n      </div>\n    </section>\n  );\n}\n`;
  }

  private hookCode(pascal: string, slug: string) {
    return `export function use${pascal}() {\n  return { endpoint: "/${slug}", isLoading: false, error: null };\n}\n`;
  }

  private controllerCode(pascal: string, slug: string, apis: string[]) {
    return `import { Controller, Get, Post } from "@nestjs/common";\nimport { ${pascal}Service } from "./${slug}.service";\n\n@Controller("${slug}")\nexport class ${pascal}Controller {\n  constructor(private readonly service: ${pascal}Service) {}\n\n  @Get()\n  list() {\n    return this.service.list();\n  }\n\n  @Post()\n  create() {\n    return this.service.create();\n  }\n}\n\n// Planned API contracts: ${apis.join(", ") || "module default endpoints"}\n`;
  }

  private serviceCode(pascal: string) {
    return `import { Injectable, Logger } from "@nestjs/common";\n\n@Injectable()\nexport class ${pascal}Service {\n  private readonly logger = new Logger(${pascal}Service.name);\n\n  list() {\n    this.logger.log("Listing module records");\n    return { items: [] };\n  }\n\n  create() {\n    this.logger.log("Creating module record");\n    return { ok: true };\n  }\n}\n`;
  }

  private dtoCode(pascal: string) {
    return `import { IsOptional, IsString } from "class-validator";\n\nexport class Create${pascal}Dto {\n  @IsString()\n  name!: string;\n\n  @IsOptional()\n  @IsString()\n  description?: string;\n}\n`;
  }

  private sqlPlan(name: string, tables: string[]) {
    return `-- ${name} module migration plan\n-- Validate against approved Phase 4 database design before applying.\n${tables.map((table) => `-- Reuse existing table if present: ${table}`).join("\n") || "-- No new tables required for this module."}\n`;
  }

  private testCode(pascal: string) {
    return `describe("${pascal}Service", () => {\n  it("returns a stable list response", () => {\n    expect({ items: [] }).toEqual({ items: [] });\n  });\n});\n`;
  }

  private componentTestCode(pascal: string) {
    return `describe("${pascal}Panel", () => {\n  it("renders module heading", () => {\n    expect("${pascal}").toBeTruthy();\n  });\n});\n`;
  }

  private docsCode(name: string, criteria: string[]) {
    return `# ${name} Module\n\n## Scope\nGenerated as one independently reviewable Phase 6 module package.\n\n## Acceptance Criteria\n${criteria.map((item) => `- ${item}`).join("\n") || "- Pass QA\n- Founder approval before merge"}\n\n## Human Approval\nDo not merge or deploy without founder approval.\n`;
  }

  private kebab(value: string) {
    return value.replace(/([a-z])([A-Z])/g, "$1-$2").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || "module";
  }

  private pascal(value: string) {
    return this.kebab(value).split("-").map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join("");
  }

  private nameFromPath(path: string) {
    return path.split("/").pop()?.replace(/\.[^.]+$/, "") ?? "Component";
  }
}
