import { Injectable } from "@nestjs/common";
import { startupReportSchema } from "@aivs/shared";
import { CeoAgent } from "../agents/ceo.agent";
import { CtoAgent } from "../agents/cto.agent";
import { FinanceAgent } from "../agents/finance.agent";
import { MarketingAgent } from "../agents/marketing.agent";
import { OpportunitiesService } from "../opportunities/opportunities.service";
import { RoadmapService } from "../roadmap/roadmap.service";

@Injectable()
export class VentureOrchestrator {
  constructor(
    private readonly opportunities: OpportunitiesService,
    private readonly ceo: CeoAgent,
    private readonly cto: CtoAgent,
    private readonly marketing: MarketingAgent,
    private readonly finance: FinanceAgent,
    private readonly roadmap: RoadmapService
  ) {}

  async generateReport(userId: string, opportunityId: string) {
    const profile = await this.opportunities.requireCompleteProfile(userId);
    const opportunity = await this.opportunities.getOpportunityForAgent(userId, opportunityId);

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
}

