import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { opportunitiesSchema, Opportunity, UserProfile } from "@aivs/shared";
import { AiJsonService } from "../agents/ai-json.service";
import { PrismaService } from "../prisma/prisma.service";
import { opportunitiesPrompt } from "../prompts/opportunities.prompt";
import { emailFromLocalUserId, localProfiles } from "../users/local-profile.store";
import { localOpportunities } from "./local-opportunity.store";

@Injectable()
export class OpportunitiesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ai: AiJsonService
  ) {}

  async generate(userId: string) {
    const profile = await this.requireCompleteProfile(userId);
    const generated = await this.generateWithFallback(profile);

    return this.prisma
      .$transaction(
        generated.opportunities.map((opportunity) =>
          this.prisma.opportunity.create({
            data: {
              userId,
              idea: opportunity.idea,
              description: opportunity.description,
              demandScore: opportunity.demandScore,
              competitionScore: opportunity.competitionScore,
              revenueScore: opportunity.revenueScore,
              score: opportunity.overallScore
            }
          })
        )
      )
      .catch(() => {
        const opportunities = generated.opportunities.map((opportunity, index) => ({
          id: `local-opportunity-${Date.now()}-${index}`,
          userId,
          idea: opportunity.idea,
          description: opportunity.description,
          demandScore: opportunity.demandScore,
          competitionScore: opportunity.competitionScore,
          revenueScore: opportunity.revenueScore,
          score: opportunity.overallScore,
          createdAt: new Date(),
          reports: []
        }));
        localOpportunities.set(userId, [...opportunities, ...(localOpportunities.get(userId) ?? [])]);
        return opportunities;
      });
  }

  private async generateWithFallback(profile: UserProfile) {
    try {
      return await this.ai.completeJson(
        opportunitiesPrompt.system,
        opportunitiesPrompt.user(profile),
        opportunitiesSchema
      );
    } catch {
      const primarySkill = profile.skills[0] ?? "AI";
      const businessType = profile.businessType ?? "Micro SaaS";
      const location = profile.location ?? "India";
      return opportunitiesSchema.parse({
        opportunities: [
          {
            idea: `${primarySkill} Workflow Automation Studio`,
            description: `A ${businessType} that automates repetitive workflows for small teams in ${location}, using the founder's existing skills and low-budget AI tooling.`,
            demandScore: 84,
            competitionScore: 58,
            revenueScore: 78,
            overallScore: 82
          },
          {
            idea: `AI Lead Qualification Assistant`,
            description: "A lightweight tool that scores inbound leads, drafts replies, and helps solo founders prioritize high-intent prospects.",
            demandScore: 82,
            competitionScore: 64,
            revenueScore: 80,
            overallScore: 81
          },
          {
            idea: `Local Business Content Engine`,
            description: `An AI content planner for local service businesses that generates posts, offers, and campaign ideas for ${location}-based customers.`,
            demandScore: 78,
            competitionScore: 52,
            revenueScore: 74,
            overallScore: 77
          },
          {
            idea: `Niche Document Intelligence Tool`,
            description: "A focused app that extracts decisions, risks, and next steps from documents for a specific industry audience.",
            demandScore: 80,
            competitionScore: 61,
            revenueScore: 79,
            overallScore: 79
          },
          {
            idea: `Founder Validation Dashboard`,
            description: "A founder operating tool that tracks ideas, interviews, waitlist signals, competitors, and launch experiments in one place.",
            demandScore: 76,
            competitionScore: 55,
            revenueScore: 72,
            overallScore: 75
          }
        ]
      });
    }
  }

  list(userId: string) {
    return this.prisma.opportunity.findMany({
      where: { userId },
      include: { reports: { orderBy: { createdAt: "desc" }, take: 1 } },
      orderBy: { createdAt: "desc" }
    }).catch(() => localOpportunities.get(userId) ?? []);
  }

  async getForUser(userId: string, id: string) {
    const opportunity = await this.prisma.opportunity.findFirst({
      where: { id, userId },
      include: {
        reports: { orderBy: { createdAt: "desc" } },
        research: true,
        competitors: true,
        validation: true,
        gaps: true,
        founderFit: true
      }
    }).catch(() => null);
    if (!opportunity) {
      const localOpportunity = localOpportunities.get(userId)?.find((item) => item.id === id);
      if (localOpportunity) {
        return {
          ...localOpportunity,
          reports: [],
          research: null,
          competitors: [],
          validation: null,
          gaps: [],
          founderFit: null
        };
      }
    }
    if (!opportunity) throw new NotFoundException("Opportunity not found");
    return opportunity;
  }

  async getOpportunityForAgent(userId: string, id: string): Promise<Opportunity> {
    const opportunity = await this.getForUser(userId, id);
    return {
      id: opportunity.id,
      idea: opportunity.idea,
      description: opportunity.description,
      demandScore: opportunity.demandScore,
      competitionScore: opportunity.competitionScore,
      revenueScore: opportunity.revenueScore,
      overallScore: opportunity.score
    };
  }

  async requireCompleteProfile(userId: string): Promise<UserProfile> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } }).catch(() => null);
    const localProfile = localProfiles.get(userId);
    if (!user && localProfile) {
      return {
        name: localProfile.name,
        email: localProfile.email,
        skills: localProfile.skills,
        budget: localProfile.budget,
        availableTime: localProfile.availableTime,
        goal: localProfile.goal,
        experienceLevel: localProfile.experienceLevel,
        industryInterest: localProfile.industryInterest,
        riskAppetite: localProfile.riskAppetite,
        businessType: localProfile.businessType,
        revenueGoal: localProfile.revenueGoal,
        teamSize: localProfile.teamSize,
        location: localProfile.location
      };
    }
    if (!user) throw new NotFoundException("User not found");
    if (user.budget === null || user.budget === undefined || !user.availableTime || !user.goal || user.skills.length === 0) {
      throw new BadRequestException("Complete onboarding before generating opportunities");
    }

    return {
      name: user.name,
      email: user.email,
      skills: user.skills,
      budget: user.budget,
      availableTime: user.availableTime,
      goal: user.goal,
      experienceLevel: user.experienceLevel ?? undefined,
      industryInterest: user.industryInterest ?? undefined,
      riskAppetite: user.riskAppetite ?? undefined,
      businessType: user.businessType ?? undefined,
      revenueGoal: user.revenueGoal ?? undefined,
      teamSize: user.teamSize ?? undefined,
      location: user.location ?? undefined
    };
  }
}
