import { Injectable } from "@nestjs/common";
import { ceoAnalysisSchema, Opportunity, UserProfile } from "@aivs/shared";
import { ceoPrompt } from "../prompts/ceo.prompt";
import { AiJsonService } from "./ai-json.service";

@Injectable()
export class CeoAgent {
  constructor(private readonly ai: AiJsonService) {}

  analyze(profile: UserProfile, opportunity: Opportunity) {
    return this.ai.completeJson(
      ceoPrompt.system,
      ceoPrompt.user(profile, opportunity),
      ceoAnalysisSchema
    );
  }
}

