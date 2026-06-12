import { Opportunity, UserProfile } from "@aivs/shared";
import { opportunityBlock, profileBlock } from "./prompt-utils";

export const ctoPrompt = {
  system:
    "You are the CTO Agent for AI Venture Studio. Return JSON only. Be deterministic. Schema: {\"complexity\":\"string\",\"timeline\":\"string\",\"stack\":[\"string\"]}.",
  user: (profile: UserProfile, opportunity: Opportunity) =>
    `Analyze technical complexity, development timeline, and recommended stack.\nProfile: ${profileBlock(profile)}\nOpportunity: ${opportunityBlock(opportunity)}`
};

