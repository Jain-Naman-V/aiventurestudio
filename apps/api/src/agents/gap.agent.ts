import { Injectable } from "@nestjs/common";
import { CompetitorIntelligence, gapAnalysisSchema, Opportunity } from "@aivs/shared";
import { AiJsonService } from "./ai-json.service";

@Injectable()
export class GapAgent {
  constructor(private readonly ai: AiJsonService) {}

  async analyze(opportunity: Opportunity, competitors: CompetitorIntelligence) {
    try {
      return await this.ai.completeJson(
        "You are a gap discovery agent. Find startup opportunities hidden inside competitor weaknesses. Return JSON only. Schema: {\"marketGaps\":[{\"title\":\"string\",\"description\":\"string\",\"opportunityLevel\":\"Low|Medium|High\"}]}",
        JSON.stringify({ opportunity, competitors }),
        gapAnalysisSchema
      );
    } catch {
      return gapAnalysisSchema.parse({
        marketGaps: [
          {
            title: "Localized onboarding and support",
            description: "Competitors often serve broad global audiences. A focused version can win by localizing onboarding, pricing, and support around the founder's target market.",
            opportunityLevel: "High"
          },
          {
            title: "Simpler AI-first workflow",
            description: "Many alternatives expose complex feature sets. A narrower AI workflow can reduce setup time and improve activation.",
            opportunityLevel: "Medium"
          }
        ]
      });
    }
  }
}

