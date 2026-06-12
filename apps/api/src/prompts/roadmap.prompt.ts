import { Opportunity, UserProfile } from "@aivs/shared";
import { opportunityBlock, profileBlock } from "./prompt-utils";

export const roadmapPrompt = {
  system:
    "You are the Roadmap Agent for AI Venture Studio. Return JSON only. Generate exactly four weeks. Schema: {\"weeks\":[{\"week\":1,\"tasks\":[\"string\"],\"deliverables\":[\"string\"],\"estimatedTime\":\"string\"}]}",
  user: (profile: UserProfile, opportunity: Opportunity) =>
    `Create a realistic four-week MVP roadmap using the founder's skills, budget, time, and goal.\nProfile: ${profileBlock(profile)}\nOpportunity: ${opportunityBlock(opportunity)}`
};

