import { Opportunity, UserProfile } from "@aivs/shared";

export function profileBlock(profile: UserProfile) {
  return JSON.stringify({
    skills: profile.skills,
    budget: profile.budget,
    availableTime: profile.availableTime,
    goal: profile.goal
  });
}

export function opportunityBlock(opportunity: Opportunity) {
  return JSON.stringify(opportunity);
}

