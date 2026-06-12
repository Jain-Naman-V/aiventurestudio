import { Injectable } from "@nestjs/common";
import { financeAnalysisSchema, Opportunity, UserProfile } from "@aivs/shared";
import { financePrompt } from "../prompts/finance.prompt";
import { AiJsonService } from "./ai-json.service";

@Injectable()
export class FinanceAgent {
  constructor(private readonly ai: AiJsonService) {}

  analyze(profile: UserProfile, opportunity: Opportunity) {
    return this.ai.completeJson(
      financePrompt.system,
      financePrompt.user(profile, opportunity),
      financeAnalysisSchema
    );
  }
}

