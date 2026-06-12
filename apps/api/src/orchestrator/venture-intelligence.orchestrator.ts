import { Injectable } from "@nestjs/common";
import { startupReportSchema } from "@aivs/shared";
import { CeoAgent } from "../agents/ceo.agent";
import { CompetitorAgent } from "../agents/competitor.agent";
import { CtoAgent } from "../agents/cto.agent";
import { FinanceAgent } from "../agents/finance.agent";
import { FounderFitAgent } from "../agents/founder-fit.agent";
import { GapAgent } from "../agents/gap.agent";
import { MarketingAgent } from "../agents/marketing.agent";
import { ValidationAgent } from "../agents/validation.agent";
import { OpportunitiesService } from "../opportunities/opportunities.service";
import { PrismaService } from "../prisma/prisma.service";
import { RoadmapService } from "../roadmap/roadmap.service";
import { ResearchService } from "../services/research.service";

@Injectable()
export class VentureIntelligenceOrchestrator {
  constructor(
    private readonly prisma: PrismaService,
    private readonly opportunities: OpportunitiesService,
    private readonly research: ResearchService,
    private readonly competitor: CompetitorAgent,
    private readonly validation: ValidationAgent,
    private readonly gap: GapAgent,
    private readonly founderFit: FounderFitAgent,
    private readonly ceo: CeoAgent,
    private readonly cto: CtoAgent,
    private readonly marketing: MarketingAgent,
    private readonly finance: FinanceAgent,
    private readonly roadmap: RoadmapService
  ) {}

  async generateReport(userId: string, opportunityId: string) {
    const profile = await this.opportunities.requireCompleteProfile(userId);
    const opportunity = await this.opportunities.getOpportunityForAgent(userId, opportunityId);

    const researchData = await this.research.researchOpportunity(opportunity.idea);
    const competitorAnalysis = await this.competitor.analyze(opportunity, researchData);
    const marketValidation = await this.validation.analyze(opportunity, researchData, competitorAnalysis);
    const gapAnalysis = await this.gap.analyze(opportunity, competitorAnalysis);
    const founderFit = await this.founderFit.analyze(profile, opportunity);

    await this.persistIntelligence(opportunityId, researchData, competitorAnalysis, marketValidation, gapAnalysis, founderFit);

    const [ceoAnalysis, ctoAnalysis, marketingAnalysis, financeAnalysis, roadmap] =
      await Promise.all([
        this.ceo.analyze(profile, opportunity),
        this.cto.analyze(profile, opportunity),
        this.marketing.analyze(profile, opportunity),
        this.finance.analyze(profile, opportunity),
        this.roadmap.generate(profile, opportunity)
      ]);

    return startupReportSchema.parse({
      opportunity,
      score: opportunity.overallScore,
      ceoAnalysis,
      ctoAnalysis,
      marketingAnalysis,
      financeAnalysis,
      roadmap
    });
  }

  private async persistIntelligence(
    opportunityId: string,
    researchData: Awaited<ReturnType<ResearchService["researchOpportunity"]>>,
    competitorAnalysis: Awaited<ReturnType<CompetitorAgent["analyze"]>>,
    marketValidation: Awaited<ReturnType<ValidationAgent["analyze"]>>,
    gapAnalysis: Awaited<ReturnType<GapAgent["analyze"]>>,
    founderFit: Awaited<ReturnType<FounderFitAgent["analyze"]>>
  ) {
    await this.prisma.$transaction([
      this.prisma.researchData.upsert({
        where: { opportunityId },
        update: {
          marketSummary: researchData.marketSummary,
          painPoints: researchData.painPoints,
          trends: researchData.trends,
          sources: researchData.sources
        },
        create: {
          opportunityId,
          marketSummary: researchData.marketSummary,
          painPoints: researchData.painPoints,
          trends: researchData.trends,
          sources: researchData.sources
        }
      }),
      this.prisma.competitor.deleteMany({ where: { opportunityId } }),
      this.prisma.gapAnalysis.deleteMany({ where: { opportunityId } }),
      this.prisma.marketValidation.upsert({
        where: { opportunityId },
        update: marketValidation,
        create: { opportunityId, ...marketValidation }
      }),
      this.prisma.founderFit.upsert({
        where: { opportunityId },
        update: founderFit,
        create: { opportunityId, ...founderFit }
      })
    ]);

    await this.prisma.competitor.createMany({
      data: competitorAnalysis.competitors.map((competitor) => ({ opportunityId, ...competitor }))
    });

    await this.prisma.gapAnalysis.createMany({
      data: gapAnalysis.marketGaps.map((gap) => ({ opportunityId, ...gap }))
    });
  }
}

