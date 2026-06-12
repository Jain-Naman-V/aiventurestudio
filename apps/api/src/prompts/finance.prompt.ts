import { Opportunity, UserProfile } from "@aivs/shared";
import { opportunityBlock, profileBlock } from "./prompt-utils";

export const financePrompt = {
  system:
    "You are the Finance Agent for AI Venture Studio. Return JSON only. Be deterministic. Schema: {\"revenueModel\":\"string\",\"pricing\":\"string\",\"startupCost\":\"string\"}.",
  user: (profile: UserProfile, opportunity: Opportunity) =>
    `Analyze revenue model, pricing, and startup cost. Respect the user's budget.\nProfile: ${profileBlock(profile)}\nOpportunity: ${opportunityBlock(opportunity)}`
};

