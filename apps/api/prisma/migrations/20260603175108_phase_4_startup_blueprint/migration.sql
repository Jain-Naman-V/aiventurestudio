-- CreateTable
CREATE TABLE "startup_blueprints" (
    "id" TEXT NOT NULL,
    "opportunity_id" TEXT NOT NULL,
    "summary_json" JSONB NOT NULL,
    "approved_blueprint" JSONB,
    "locked" BOOLEAN NOT NULL DEFAULT false,
    "locked_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "startup_blueprints_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "blueprint_approvals" (
    "id" TEXT NOT NULL,
    "opportunity_id" TEXT NOT NULL,
    "section" TEXT NOT NULL,
    "approved" BOOLEAN NOT NULL DEFAULT false,
    "approved_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "blueprint_approvals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "blueprint_versions" (
    "id" TEXT NOT NULL,
    "opportunity_id" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "snapshot" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "blueprint_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "prds" (
    "id" TEXT NOT NULL,
    "opportunity_id" TEXT NOT NULL,
    "content_json" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "prds_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_stories" (
    "id" TEXT NOT NULL,
    "opportunity_id" TEXT NOT NULL,
    "content_json" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_stories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "screen_plans" (
    "id" TEXT NOT NULL,
    "opportunity_id" TEXT NOT NULL,
    "content_json" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "screen_plans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "database_schemas" (
    "id" TEXT NOT NULL,
    "opportunity_id" TEXT NOT NULL,
    "content_json" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "database_schemas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "api_designs" (
    "id" TEXT NOT NULL,
    "opportunity_id" TEXT NOT NULL,
    "content_json" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "api_designs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "architecture_plans" (
    "id" TEXT NOT NULL,
    "opportunity_id" TEXT NOT NULL,
    "content_json" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "architecture_plans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sprint_plans" (
    "id" TEXT NOT NULL,
    "opportunity_id" TEXT NOT NULL,
    "content_json" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sprint_plans_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "startup_blueprints_opportunity_id_key" ON "startup_blueprints"("opportunity_id");

-- CreateIndex
CREATE INDEX "blueprint_approvals_opportunity_id_idx" ON "blueprint_approvals"("opportunity_id");

-- CreateIndex
CREATE UNIQUE INDEX "blueprint_approvals_opportunity_id_section_key" ON "blueprint_approvals"("opportunity_id", "section");

-- CreateIndex
CREATE INDEX "blueprint_versions_opportunity_id_type_idx" ON "blueprint_versions"("opportunity_id", "type");

-- CreateIndex
CREATE UNIQUE INDEX "prds_opportunity_id_key" ON "prds"("opportunity_id");

-- CreateIndex
CREATE UNIQUE INDEX "user_stories_opportunity_id_key" ON "user_stories"("opportunity_id");

-- CreateIndex
CREATE UNIQUE INDEX "screen_plans_opportunity_id_key" ON "screen_plans"("opportunity_id");

-- CreateIndex
CREATE UNIQUE INDEX "database_schemas_opportunity_id_key" ON "database_schemas"("opportunity_id");

-- CreateIndex
CREATE UNIQUE INDEX "api_designs_opportunity_id_key" ON "api_designs"("opportunity_id");

-- CreateIndex
CREATE UNIQUE INDEX "architecture_plans_opportunity_id_key" ON "architecture_plans"("opportunity_id");

-- CreateIndex
CREATE UNIQUE INDEX "sprint_plans_opportunity_id_key" ON "sprint_plans"("opportunity_id");

-- AddForeignKey
ALTER TABLE "startup_blueprints" ADD CONSTRAINT "startup_blueprints_opportunity_id_fkey" FOREIGN KEY ("opportunity_id") REFERENCES "opportunities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "blueprint_approvals" ADD CONSTRAINT "blueprint_approvals_opportunity_id_fkey" FOREIGN KEY ("opportunity_id") REFERENCES "opportunities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "blueprint_versions" ADD CONSTRAINT "blueprint_versions_opportunity_id_fkey" FOREIGN KEY ("opportunity_id") REFERENCES "opportunities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "prds" ADD CONSTRAINT "prds_opportunity_id_fkey" FOREIGN KEY ("opportunity_id") REFERENCES "opportunities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_stories" ADD CONSTRAINT "user_stories_opportunity_id_fkey" FOREIGN KEY ("opportunity_id") REFERENCES "opportunities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "screen_plans" ADD CONSTRAINT "screen_plans_opportunity_id_fkey" FOREIGN KEY ("opportunity_id") REFERENCES "opportunities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "database_schemas" ADD CONSTRAINT "database_schemas_opportunity_id_fkey" FOREIGN KEY ("opportunity_id") REFERENCES "opportunities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "api_designs" ADD CONSTRAINT "api_designs_opportunity_id_fkey" FOREIGN KEY ("opportunity_id") REFERENCES "opportunities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "architecture_plans" ADD CONSTRAINT "architecture_plans_opportunity_id_fkey" FOREIGN KEY ("opportunity_id") REFERENCES "opportunities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sprint_plans" ADD CONSTRAINT "sprint_plans_opportunity_id_fkey" FOREIGN KEY ("opportunity_id") REFERENCES "opportunities"("id") ON DELETE CASCADE ON UPDATE CASCADE;
