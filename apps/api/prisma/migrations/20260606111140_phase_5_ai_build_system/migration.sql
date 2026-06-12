-- CreateTable
CREATE TABLE "build_workspaces" (
    "id" TEXT NOT NULL,
    "opportunity_id" TEXT NOT NULL,
    "knowledge_base" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "build_workspaces_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "repository_structures" (
    "id" TEXT NOT NULL,
    "opportunity_id" TEXT NOT NULL,
    "content_json" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "repository_structures_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "frontend_architectures" (
    "id" TEXT NOT NULL,
    "opportunity_id" TEXT NOT NULL,
    "content_json" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "frontend_architectures_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "backend_architectures" (
    "id" TEXT NOT NULL,
    "opportunity_id" TEXT NOT NULL,
    "content_json" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "backend_architectures_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "database_migration_plans" (
    "id" TEXT NOT NULL,
    "opportunity_id" TEXT NOT NULL,
    "content_json" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "database_migration_plans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "build_modules" (
    "id" TEXT NOT NULL,
    "opportunity_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "content_json" JSONB NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'planned',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "build_modules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "development_tasks" (
    "id" TEXT NOT NULL,
    "opportunity_id" TEXT NOT NULL,
    "module_id" TEXT,
    "title" TEXT NOT NULL,
    "content_json" JSONB NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'todo',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "development_tasks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "codex_prompts" (
    "id" TEXT NOT NULL,
    "opportunity_id" TEXT NOT NULL,
    "module_id" TEXT,
    "title" TEXT NOT NULL,
    "content_json" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "codex_prompts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dependency_graphs" (
    "id" TEXT NOT NULL,
    "opportunity_id" TEXT NOT NULL,
    "content_json" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "dependency_graphs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "prompt_versions" (
    "id" TEXT NOT NULL,
    "opportunity_id" TEXT NOT NULL,
    "prompt_id" TEXT,
    "title" TEXT NOT NULL,
    "snapshot" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "prompt_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "build_progress" (
    "id" TEXT NOT NULL,
    "opportunity_id" TEXT NOT NULL,
    "content_json" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "build_progress_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "build_workspaces_opportunity_id_key" ON "build_workspaces"("opportunity_id");

-- CreateIndex
CREATE UNIQUE INDEX "repository_structures_opportunity_id_key" ON "repository_structures"("opportunity_id");

-- CreateIndex
CREATE UNIQUE INDEX "frontend_architectures_opportunity_id_key" ON "frontend_architectures"("opportunity_id");

-- CreateIndex
CREATE UNIQUE INDEX "backend_architectures_opportunity_id_key" ON "backend_architectures"("opportunity_id");

-- CreateIndex
CREATE UNIQUE INDEX "database_migration_plans_opportunity_id_key" ON "database_migration_plans"("opportunity_id");

-- CreateIndex
CREATE INDEX "build_modules_opportunity_id_idx" ON "build_modules"("opportunity_id");

-- CreateIndex
CREATE UNIQUE INDEX "build_modules_opportunity_id_name_key" ON "build_modules"("opportunity_id", "name");

-- CreateIndex
CREATE INDEX "development_tasks_opportunity_id_idx" ON "development_tasks"("opportunity_id");

-- CreateIndex
CREATE INDEX "development_tasks_module_id_idx" ON "development_tasks"("module_id");

-- CreateIndex
CREATE INDEX "codex_prompts_opportunity_id_idx" ON "codex_prompts"("opportunity_id");

-- CreateIndex
CREATE INDEX "codex_prompts_module_id_idx" ON "codex_prompts"("module_id");

-- CreateIndex
CREATE UNIQUE INDEX "dependency_graphs_opportunity_id_key" ON "dependency_graphs"("opportunity_id");

-- CreateIndex
CREATE INDEX "prompt_versions_opportunity_id_idx" ON "prompt_versions"("opportunity_id");

-- CreateIndex
CREATE INDEX "prompt_versions_prompt_id_idx" ON "prompt_versions"("prompt_id");

-- CreateIndex
CREATE UNIQUE INDEX "build_progress_opportunity_id_key" ON "build_progress"("opportunity_id");

-- AddForeignKey
ALTER TABLE "build_workspaces" ADD CONSTRAINT "build_workspaces_opportunity_id_fkey" FOREIGN KEY ("opportunity_id") REFERENCES "opportunities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "repository_structures" ADD CONSTRAINT "repository_structures_opportunity_id_fkey" FOREIGN KEY ("opportunity_id") REFERENCES "opportunities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "frontend_architectures" ADD CONSTRAINT "frontend_architectures_opportunity_id_fkey" FOREIGN KEY ("opportunity_id") REFERENCES "opportunities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "backend_architectures" ADD CONSTRAINT "backend_architectures_opportunity_id_fkey" FOREIGN KEY ("opportunity_id") REFERENCES "opportunities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "database_migration_plans" ADD CONSTRAINT "database_migration_plans_opportunity_id_fkey" FOREIGN KEY ("opportunity_id") REFERENCES "opportunities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "build_modules" ADD CONSTRAINT "build_modules_opportunity_id_fkey" FOREIGN KEY ("opportunity_id") REFERENCES "opportunities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "development_tasks" ADD CONSTRAINT "development_tasks_opportunity_id_fkey" FOREIGN KEY ("opportunity_id") REFERENCES "opportunities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "development_tasks" ADD CONSTRAINT "development_tasks_module_id_fkey" FOREIGN KEY ("module_id") REFERENCES "build_modules"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "codex_prompts" ADD CONSTRAINT "codex_prompts_opportunity_id_fkey" FOREIGN KEY ("opportunity_id") REFERENCES "opportunities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "codex_prompts" ADD CONSTRAINT "codex_prompts_module_id_fkey" FOREIGN KEY ("module_id") REFERENCES "build_modules"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dependency_graphs" ADD CONSTRAINT "dependency_graphs_opportunity_id_fkey" FOREIGN KEY ("opportunity_id") REFERENCES "opportunities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "prompt_versions" ADD CONSTRAINT "prompt_versions_opportunity_id_fkey" FOREIGN KEY ("opportunity_id") REFERENCES "opportunities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "build_progress" ADD CONSTRAINT "build_progress_opportunity_id_fkey" FOREIGN KEY ("opportunity_id") REFERENCES "opportunities"("id") ON DELETE CASCADE ON UPDATE CASCADE;
