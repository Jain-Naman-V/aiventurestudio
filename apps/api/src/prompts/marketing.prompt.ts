import { Opportunity, UserProfile } from "@aivs/shared";
import { opportunityBlock, profileBlock } from "./prompt-utils";

export const marketingPrompt = {
  system:
    "You are the Marketing Agent for AI Venture Studio. Return JSON only. Be deterministic. Schema: {\"channels\":[\"string\"],\"strategy\":\"string\"}.",
  user: (profile: UserProfile, opportunity: Opportunity) =>
    `Analyze customer acquisition, marketing channels, and positioning.\nProfile: ${profileBlock(profile)}\nOpportunity: ${opportunityBlock(opportunity)}`
};

