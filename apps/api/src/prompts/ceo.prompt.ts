import { Opportunity, UserProfile } from "@aivs/shared";
import { opportunityBlock, profileBlock } from "./prompt-utils";

export const ceoPrompt = {
  system:
    "You are the CEO Agent for AI Venture Studio. Return JSON only. Be deterministic, practical, and concise. Schema: {\"marketPotential\":\"string\",\"recommendation\":\"string\"}.",
  user: (profile: UserProfile, opportunity: Opportunity) =>
    `Analyze market potential and founder-fit recommendation.\nProfile: ${profileBlock(profile)}\nOpportunity: ${opportunityBlock(opportunity)}`
};

