import { Injectable } from "@nestjs/common";
import { competitorIntelligenceSchema, Opportunity, ResearchData } from "@aivs/shared";
import { ResearchService } from "../services/research.service";
import { AiJsonService } from "./ai-json.service";

@Injectable()
export class CompetitorAgent {
  constructor(
    private readonly research: ResearchService,
    private readonly ai: AiJsonService
  ) {}

  async analyze(opportunity: Opportunity, researchData: ResearchData) {
    const competitorResearch = await this.research.competitorResearch(opportunity.idea);

    try {
      return await this.ai.completeJson(
        "You are a competitor intelligence analyst. Return JSON only with 3-10 competitors. Use provided sources and mark uncertainty through cautious descriptions. Schema: {\"competitors\":[{\"name\":\"string\",\"website\":\"https://...\",\"description\":\"string\",\"strengths\":[\"string\"],\"weaknesses\":[\"string\"],\"targetAudience\":\"string\",\"pricingModel\":\"string\"}]}",
        JSON.stringify({ opportunity, researchData, competitorResearch }),
        competitorIntelligenceSchema
      );
    } catch {
      return {
        competitors: competitorResearch.sources.slice(0, 3).map((source, index) => ({
          name: source.title,
          website: source.url,
          description: `Potential competitor or market reference for ${opportunity.idea}.`,
          strengths: ["Existing market visibility", "Relevant positioning"],
          weaknesses: ["Specific product gaps require manual review", "Localization and pricing fit are unclear"],
          targetAudience: "Early adopters and customers searching for category solutions",
          pricingModel: index === 0 ? "Unknown" : "Likely SaaS or service pricing"
        }))
      };
    }
  }
}

