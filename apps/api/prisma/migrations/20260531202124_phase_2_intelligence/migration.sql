-- AlterTable
ALTER TABLE "users" ADD COLUMN     "business_type" TEXT,
ADD COLUMN     "experience_level" TEXT,
ADD COLUMN     "industry_interest" TEXT,
ADD COLUMN     "location" TEXT,
ADD COLUMN     "revenue_goal" TEXT,
ADD COLUMN     "risk_appetite" TEXT,
ADD COLUMN     "team_size" TEXT;

-- CreateTable
CREATE TABLE "research_data" (
    "id" TEXT NOT NULL,
    "opportunity_id" TEXT NOT NULL,
    "market_summary" TEXT NOT NULL,
    "pain_points" TEXT[],
    "trends" TEXT[],
    "sources" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "research_data_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "competitors" (
    "id" TEXT NOT NULL,
    "opportunity_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "website" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "strengths" TEXT[],
    "weaknesses" TEXT[],
    "target_audience" TEXT NOT NULL,
    "pricing_model" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "competitors_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "market_validations" (
    "id" TEXT NOT NULL,
    "opportunity_id" TEXT NOT NULL,
    "market_score" INTEGER NOT NULL,
    "growth_score" INTEGER NOT NULL,
    "competition_score" INTEGER NOT NULL,
    "validation_summary" TEXT NOT NULL,
    "evidence" TEXT[],
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "market_validations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "gap_analyses" (
    "id" TEXT NOT NULL,
    "opportunity_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "opportunity_level" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "gap_analyses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "founder_fits" (
    "id" TEXT NOT NULL,
    "opportunity_id" TEXT NOT NULL,
    "fit_score" INTEGER NOT NULL,
    "strengths" TEXT[],
    "risks" TEXT[],
    "recommendation" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "founder_fits_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "research_data_opportunity_id_key" ON "research_data"("opportunity_id");

-- CreateIndex
CREATE INDEX "competitors_opportunity_id_idx" ON "competitors"("opportunity_id");

-- CreateIndex
CREATE UNIQUE INDEX "market_validations_opportunity_id_key" ON "market_validations"("opportunity_id");

-- CreateIndex
CREATE INDEX "gap_analyses_opportunity_id_idx" ON "gap_analyses"("opportunity_id");

-- CreateIndex
CREATE UNIQUE INDEX "founder_fits_opportunity_id_key" ON "founder_fits"("opportunity_id");

-- AddForeignKey
ALTER TABLE "research_data" ADD CONSTRAINT "research_data_opportunity_id_fkey" FOREIGN KEY ("opportunity_id") REFERENCES "opportunities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "competitors" ADD CONSTRAINT "competitors_opportunity_id_fkey" FOREIGN KEY ("opportunity_id") REFERENCES "opportunities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "market_validations" ADD CONSTRAINT "market_validations_opportunity_id_fkey" FOREIGN KEY ("opportunity_id") REFERENCES "opportunities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "gap_analyses" ADD CONSTRAINT "gap_analyses_opportunity_id_fkey" FOREIGN KEY ("opportunity_id") REFERENCES "opportunities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "founder_fits" ADD CONSTRAINT "founder_fits_opportunity_id_fkey" FOREIGN KEY ("opportunity_id") REFERENCES "opportunities"("id") ON DELETE CASCADE ON UPDATE CASCADE;
