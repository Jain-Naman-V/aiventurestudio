import { Injectable } from "@nestjs/common";
import { marketingAnalysisSchema, Opportunity, UserProfile } from "@aivs/shared";
import { marketingPrompt } from "../prompts/marketing.prompt";
import { AiJsonService } from "./ai-json.service";

@Injectable()
export class MarketingAgent {
  constructor(private readonly ai: AiJsonService) {}

  analyze(profile: UserProfile, opportunity: Opportunity) {
    return this.ai.completeJson(
      marketingPrompt.system,
      marketingPrompt.user(profile, opportunity),
      marketingAnalysisSchema
    );
  }
}

