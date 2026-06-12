import { Injectable } from "@nestjs/common";
import { ctoAnalysisSchema, Opportunity, UserProfile } from "@aivs/shared";
import { ctoPrompt } from "../prompts/cto.prompt";
import { AiJsonService } from "./ai-json.service";

@Injectable()
export class CtoAgent {
  constructor(private readonly ai: AiJsonService) {}

  analyze(profile: UserProfile, opportunity: Opportunity) {
    return this.ai.completeJson(
      ctoPrompt.system,
      ctoPrompt.user(profile, opportunity),
      ctoAnalysisSchema
    );
  }
}

