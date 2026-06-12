-- CreateTable
CREATE TABLE "generated_modules" (
    "id" TEXT NOT NULL,
    "opportunity_id" TEXT NOT NULL,
    "build_module_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "package_json" JSONB NOT NULL,
    "frontend_code" JSONB NOT NULL,
    "backend_code" JSONB NOT NULL,
    "database_changes" JSONB NOT NULL,
    "tests" JSONB NOT NULL,
    "docs" JSONB NOT NULL,
    "deployment_assets" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "generated_modules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "build_versions" (
    "id" TEXT NOT NULL,
    "opportunity_id" TEXT NOT NULL,
    "generated_module_id" TEXT,
    "version_number" INTEGER NOT NULL,
    "snapshot_json" JSONB NOT NULL,
    "preview_url" TEXT,
    "qa_report_json" JSONB,
    "feedback_json" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "build_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "component_versions" (
    "id" TEXT NOT NULL,
    "opportunity_id" TEXT NOT NULL,
    "generated_module_id" TEXT NOT NULL,
    "component_name" TEXT NOT NULL,
    "file_path" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "version_number" INTEGER NOT NULL,
    "feedback_json" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "component_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "preview_deployments" (
    "id" TEXT NOT NULL,
    "opportunity_id" TEXT NOT NULL,
    "generated_module_id" TEXT NOT NULL,
    "preview_url" TEXT NOT NULL,
    "build_status" TEXT NOT NULL,
    "deployment_logs" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "preview_deployments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "feedback" (
    "id" TEXT NOT NULL,
    "opportunity_id" TEXT NOT NULL,
    "generated_module_id" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "impact_json" JSONB NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'open',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "feedback_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "qa_reports" (
    "id" TEXT NOT NULL,
    "opportunity_id" TEXT NOT NULL,
    "generated_module_id" TEXT NOT NULL,
    "passed" BOOLEAN NOT NULL,
    "content_json" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "qa_reports_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "build_artifacts" (
    "id" TEXT NOT NULL,
    "opportunity_id" TEXT NOT NULL,
    "generated_module_id" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "path" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "metadata" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "build_artifacts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "repository_states" (
    "id" TEXT NOT NULL,
    "opportunity_id" TEXT NOT NULL,
    "content_json" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "repository_states_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "module_states" (
    "id" TEXT NOT NULL,
    "build_module_id" TEXT NOT NULL,
    "generated_module_id" TEXT,
    "status" TEXT NOT NULL DEFAULT 'not_started',
    "progress_json" JSONB NOT NULL,
    "approved_at" TIMESTAMP(3),
    "merged_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "module_states_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "generated_modules_opportunity_id_idx" ON "generated_modules"("opportunity_id");

-- CreateIndex
CREATE UNIQUE INDEX "generated_modules_build_module_id_key" ON "generated_modules"("build_module_id");

-- CreateIndex
CREATE INDEX "build_versions_generated_module_id_idx" ON "build_versions"("generated_module_id");

-- CreateIndex
CREATE UNIQUE INDEX "build_versions_opportunity_id_version_number_key" ON "build_versions"("opportunity_id", "version_number");

-- CreateIndex
CREATE INDEX "component_versions_opportunity_id_idx" ON "component_versions"("opportunity_id");

-- CreateIndex
CREATE INDEX "component_versions_generated_module_id_idx" ON "component_versions"("generated_module_id");

-- CreateIndex
CREATE INDEX "preview_deployments_opportunity_id_idx" ON "preview_deployments"("opportunity_id");

-- CreateIndex
CREATE INDEX "preview_deployments_generated_module_id_idx" ON "preview_deployments"("generated_module_id");

-- CreateIndex
CREATE INDEX "feedback_opportunity_id_idx" ON "feedback"("opportunity_id");

-- CreateIndex
CREATE INDEX "feedback_generated_module_id_idx" ON "feedback"("generated_module_id");

-- CreateIndex
CREATE INDEX "qa_reports_opportunity_id_idx" ON "qa_reports"("opportunity_id");

-- CreateIndex
CREATE INDEX "qa_reports_generated_module_id_idx" ON "qa_reports"("generated_module_id");

-- CreateIndex
CREATE INDEX "build_artifacts_opportunity_id_idx" ON "build_artifacts"("opportunity_id");

-- CreateIndex
CREATE INDEX "build_artifacts_generated_module_id_idx" ON "build_artifacts"("generated_module_id");

-- CreateIndex
CREATE UNIQUE INDEX "repository_states_opportunity_id_key" ON "repository_states"("opportunity_id");

-- CreateIndex
CREATE UNIQUE INDEX "module_states_build_module_id_key" ON "module_states"("build_module_id");

-- CreateIndex
CREATE UNIQUE INDEX "module_states_generated_module_id_key" ON "module_states"("generated_module_id");

-- AddForeignKey
ALTER TABLE "generated_modules" ADD CONSTRAINT "generated_modules_opportunity_id_fkey" FOREIGN KEY ("opportunity_id") REFERENCES "opportunities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "generated_modules" ADD CONSTRAINT "generated_modules_build_module_id_fkey" FOREIGN KEY ("build_module_id") REFERENCES "build_modules"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "build_versions" ADD CONSTRAINT "build_versions_opportunity_id_fkey" FOREIGN KEY ("opportunity_id") REFERENCES "opportunities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "build_versions" ADD CONSTRAINT "build_versions_generated_module_id_fkey" FOREIGN KEY ("generated_module_id") REFERENCES "generated_modules"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "component_versions" ADD CONSTRAINT "component_versions_opportunity_id_fkey" FOREIGN KEY ("opportunity_id") REFERENCES "opportunities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "component_versions" ADD CONSTRAINT "component_versions_generated_module_id_fkey" FOREIGN KEY ("generated_module_id") REFERENCES "generated_modules"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "preview_deployments" ADD CONSTRAINT "preview_deployments_opportunity_id_fkey" FOREIGN KEY ("opportunity_id") REFERENCES "opportunities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "preview_deployments" ADD CONSTRAINT "preview_deployments_generated_module_id_fkey" FOREIGN KEY ("generated_module_id") REFERENCES "generated_modules"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "feedback" ADD CONSTRAINT "feedback_opportunity_id_fkey" FOREIGN KEY ("opportunity_id") REFERENCES "opportunities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "feedback" ADD CONSTRAINT "feedback_generated_module_id_fkey" FOREIGN KEY ("generated_module_id") REFERENCES "generated_modules"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "qa_reports" ADD CONSTRAINT "qa_reports_opportunity_id_fkey" FOREIGN KEY ("opportunity_id") REFERENCES "opportunities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "qa_reports" ADD CONSTRAINT "qa_reports_generated_module_id_fkey" FOREIGN KEY ("generated_module_id") REFERENCES "generated_modules"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "build_artifacts" ADD CONSTRAINT "build_artifacts_opportunity_id_fkey" FOREIGN KEY ("opportunity_id") REFERENCES "opportunities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "build_artifacts" ADD CONSTRAINT "build_artifacts_generated_module_id_fkey" FOREIGN KEY ("generated_module_id") REFERENCES "generated_modules"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "repository_states" ADD CONSTRAINT "repository_states_opportunity_id_fkey" FOREIGN KEY ("opportunity_id") REFERENCES "opportunities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "module_states" ADD CONSTRAINT "module_states_build_module_id_fkey" FOREIGN KEY ("build_module_id") REFERENCES "build_modules"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "module_states" ADD CONSTRAINT "module_states_generated_module_id_fkey" FOREIGN KEY ("generated_module_id") REFERENCES "generated_modules"("id") ON DELETE SET NULL ON UPDATE CASCADE;
