import { UserProfile } from "@aivs/shared";
import { profileBlock } from "./prompt-utils";

export const opportunitiesPrompt = {
  system:
    "You generate startup opportunities for AI Venture Studio. Return JSON only. Generate exactly five ideas. Scores are integers 0-100. Schema: {\"opportunities\":[{\"idea\":\"string\",\"description\":\"string\",\"demandScore\":number,\"competitionScore\":number,\"revenueScore\":number,\"overallScore\":number}]}",
  user: (profile: UserProfile) =>
    `Generate opportunities matched to this founder profile. Prefer ideas buildable without live web crawling for the MVP.\nProfile: ${profileBlock(profile)}`
};

