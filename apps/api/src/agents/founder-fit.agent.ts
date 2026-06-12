import { Injectable } from "@nestjs/common";
import { founderFitSchema, Opportunity, UserProfile } from "@aivs/shared";
import { AiJsonService } from "./ai-json.service";

@Injectable()
export class FounderFitAgent {
  constructor(private readonly ai: AiJsonService) {}

  async analyze(profile: UserProfile, opportunity: Opportunity) {
    try {
      return await this.ai.completeJson(
        "You are a founder fit analyst. Compare the opportunity against skills, budget, time, goal, experience, industry interest, risk appetite, business type, revenue goal, team size, and location. Return JSON only. Schema: {\"fitScore\":number,\"strengths\":[\"string\"],\"risks\":[\"string\"],\"recommendation\":\"string\"}.",
        JSON.stringify({ profile, opportunity }),
        founderFitSchema
      );
    } catch {
      return founderFitSchema.parse({
        fitScore: profile.skills.length ? 78 : 55,
        strengths: [`Skills match: ${profile.skills.join(", ")}`, `Available time: ${profile.availableTime}`],
        risks: [`Budget constraint: ₹${profile.budget}`, "Founder should validate demand before building a broad feature set"],
        recommendation: `${opportunity.idea} is a reasonable fit if scoped as a lean ${profile.businessType ?? "MVP"} and validated with target users before paid buildout.`
      });
    }
  }
}

