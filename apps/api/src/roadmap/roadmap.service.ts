import { Injectable } from "@nestjs/common";
import { Opportunity, roadmapSchema, UserProfile } from "@aivs/shared";
import { AiJsonService } from "../agents/ai-json.service";
import { roadmapPrompt } from "../prompts/roadmap.prompt";

@Injectable()
export class RoadmapService {
  constructor(private readonly ai: AiJsonService) {}

  generate(profile: UserProfile, opportunity: Opportunity) {
    return this.ai.completeJson(
      roadmapPrompt.system,
      roadmapPrompt.user(profile, opportunity),
      roadmapSchema
    );
  }
}

