import { Injectable } from "@nestjs/common";
import { competitorIntelligenceSchema, marketValidationSchema, Opportunity, ResearchData } from "@aivs/shared";
import { AiJsonService } from "./ai-json.service";

@Injectable()
export class ValidationAgent {
  constructor(private readonly ai: AiJsonService) {}

  async analyze(opportunity: Opportunity, researchData: ResearchData, competitors: unknown) {
    const parsedCompetitors = competitorIntelligenceSchema.parse(competitors);

    try {
      return await this.ai.completeJson(
        "You are a market validation analyst. Return JSON only. Every score must be justified by evidence from research, sources, or competitor data. Schema: {\"marketScore\":number,\"growthScore\":number,\"competitionScore\":number,\"validationSummary\":\"string\",\"evidence\":[\"string\"]}.",
        JSON.stringify({ opportunity, researchData, competitors: parsedCompetitors }),
        marketValidationSchema
      );
    } catch {
      return marketValidationSchema.parse({
        marketScore: opportunity.demandScore,
        growthScore: Math.round((opportunity.demandScore + opportunity.revenueScore) / 2),
        competitionScore: opportunity.competitionScore,
        validationSummary: `${opportunity.idea} has an initial validation signal based on demand score, revenue score, and available research sources.`,
        evidence: [
          `Demand score is ${opportunity.demandScore}/100 from the original opportunity generation.`,
          `Revenue score is ${opportunity.revenueScore}/100 and ${parsedCompetitors.competitors.length} competitor references were identified.`,
          `Research summary: ${researchData.marketSummary}`
        ]
      });
    }
  }
}

