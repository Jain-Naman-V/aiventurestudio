import { Injectable, NotFoundException } from "@nestjs/common";
import { StartupReport } from "@aivs/shared";
import { VentureIntelligenceOrchestrator } from "../orchestrator/venture-intelligence.orchestrator";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class ReportsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly orchestrator: VentureIntelligenceOrchestrator
  ) {}

  async generate(userId: string, opportunityId: string) {
    const existingReport = await this.prisma.report.findFirst({
      where: { opportunityId, opportunity: { userId } },
      include: { opportunity: { include: this.opportunityInclude() } },
      orderBy: { createdAt: "desc" }
    });

    if (existingReport && this.hasIntelligence(existingReport.opportunity)) return existingReport;

    let report: StartupReport;
    try {
      report = await this.withTimeout(
        this.orchestrator.generateReport(userId, opportunityId),
        25_000,
        "Report generation timed out"
      );
    } catch (error) {
      report = await this.generateFallbackReport(userId, opportunityId);
    }

    return this.prisma.report.create({
      data: {
        opportunityId,
        ceoReport: report.ceoAnalysis,
        ctoReport: report.ctoAnalysis,
        marketingReport: report.marketingAnalysis,
        financeReport: report.financeAnalysis,
        roadmap: report.roadmap
      },
      include: { opportunity: { include: this.opportunityInclude() } }
    });
  }

  async get(userId: string, id: string) {
    const report = await this.prisma.report.findFirst({
      where: { id, opportunity: { userId } },
      include: { opportunity: { include: this.opportunityInclude() } }
    });
    if (!report) throw new NotFoundException("Report not found");
    return report;
  }

  private withTimeout<T>(promise: Promise<T>, timeoutMs: number, message: string) {
    return Promise.race([
      promise,
      new Promise<T>((_, reject) => {
        setTimeout(() => reject(new Error(message)), timeoutMs);
      })
    ]);
  }

  private async generateFallbackReport(userId: string, opportunityId: string): Promise<StartupReport> {
    const opportunity = await this.prisma.opportunity.findFirst({
      where: { id: opportunityId, userId },
      include: { user: true }
    });
    if (!opportunity) throw new NotFoundException("Opportunity not found");

    const skillText = opportunity.user.skills.join(", ") || "the founder's current skills";
    const time = opportunity.user.availableTime ?? "available founder time";
    const budget = opportunity.user.budget ?? 0;
    const research = {
      marketSummary: `${opportunity.idea} targets a specific workflow with demand score ${opportunity.demandScore}/100 and revenue score ${opportunity.revenueScore}/100. Live source-backed research will improve this section once TAVILY_API_KEY and AI quota are available.`,
      painPoints: ["Customers lose time comparing tools manually", "Existing solutions may not fit local pricing or workflow needs", "Users want faster setup and clearer value"],
      trends: ["Vertical AI tools are becoming more common", "Lean founders can validate with niche landing pages", "Customers reward simple workflows over broad platforms"],
      sources: [
        {
          title: "Tavily Search API",
          url: "https://docs.tavily.com/api-reference/endpoint/search",
          sourceType: "Documentation"
        }
      ]
    };
    const competitors = [
      {
        name: "Manual workflow and spreadsheets",
        website: "https://www.google.com/search?q=manual+workflow+spreadsheets",
        description: "The current default alternative for users before adopting a focused tool.",
        strengths: ["Free to start", "Flexible"],
        weaknesses: ["Time-consuming", "No AI automation", "Hard to scale"],
        targetAudience: "Budget-conscious early users",
        pricingModel: "Free/manual effort"
      },
      {
        name: "Generic AI assistants",
        website: "https://www.google.com/search?q=AI+assistant+tools",
        description: "Broad AI tools that users adapt for niche workflows.",
        strengths: ["Powerful language generation", "Low setup cost"],
        weaknesses: ["Not purpose-built", "Weak domain workflow", "Limited structured tracking"],
        targetAudience: "General productivity users",
        pricingModel: "Subscription"
      },
      {
        name: "Niche SaaS competitors",
        website: "https://www.google.com/search?q=niche+saas+competitors",
        description: "Existing category-specific products serving similar customer jobs.",
        strengths: ["Established market trust", "Existing feature depth"],
        weaknesses: ["May be expensive", "May lack localization", "May have weak onboarding"],
        targetAudience: "Category buyers",
        pricingModel: "SaaS subscription"
      }
    ];
    const validation = {
      marketScore: opportunity.demandScore,
      growthScore: Math.round((opportunity.demandScore + opportunity.revenueScore) / 2),
      competitionScore: opportunity.competitionScore,
      validationSummary: `${opportunity.idea} has a practical validation signal, but live web evidence should be added before major spending.`,
      evidence: [
        `Demand score: ${opportunity.demandScore}/100`,
        `Revenue score: ${opportunity.revenueScore}/100`,
        `Competition score: ${opportunity.competitionScore}/100`
      ]
    };
    const gaps = [
      {
        title: "Localized, low-cost positioning",
        description: "A lean product can win by focusing on a local segment and lower setup cost.",
        opportunityLevel: "High"
      },
      {
        title: "Guided onboarding",
        description: "Existing alternatives often require users to figure out prompts and workflows themselves.",
        opportunityLevel: "Medium"
      }
    ];
    const founderFit = {
      fitScore: opportunity.user.skills.length ? 78 : 55,
      strengths: [`Skills match: ${skillText}`, `Available time: ${time}`],
      risks: [`Budget constraint: ₹${budget}`, "Requires validation before feature expansion"],
      recommendation: `${opportunity.idea} is a reasonable fit if scoped as a lean MVP and validated with target users before paid buildout.`
    };

    await this.prisma.$transaction([
      this.prisma.researchData.upsert({
        where: { opportunityId },
        update: research,
        create: { opportunityId, ...research }
      }),
      this.prisma.competitor.deleteMany({ where: { opportunityId } }),
      this.prisma.gapAnalysis.deleteMany({ where: { opportunityId } }),
      this.prisma.marketValidation.upsert({
        where: { opportunityId },
        update: validation,
        create: { opportunityId, ...validation }
      }),
      this.prisma.founderFit.upsert({
        where: { opportunityId },
        update: founderFit,
        create: { opportunityId, ...founderFit }
      })
    ]);
    await this.prisma.competitor.createMany({ data: competitors.map((competitor) => ({ opportunityId, ...competitor })) });
    await this.prisma.gapAnalysis.createMany({ data: gaps.map((gap) => ({ opportunityId, ...gap })) });

    return {
      opportunity: {
        id: opportunity.id,
        idea: opportunity.idea,
        description: opportunity.description,
        demandScore: opportunity.demandScore,
        competitionScore: opportunity.competitionScore,
        revenueScore: opportunity.revenueScore,
        overallScore: opportunity.score
      },
      score: opportunity.score,
      ceoAnalysis: {
        marketPotential: `${opportunity.idea} has a strong MVP signal with demand ${opportunity.demandScore}/100 and revenue potential ${opportunity.revenueScore}/100. Competition is ${opportunity.competitionScore}/100, so the first version should focus on a narrow customer segment.`,
        recommendation: `Proceed with a lean validation sprint. Use ${skillText} to build the smallest useful workflow, keep spend within ₹${budget}, and validate willingness to pay before expanding features.`
      },
      ctoAnalysis: {
        complexity: opportunity.score >= 85 ? "Medium" : "Low to Medium",
        timeline: `4 weeks at ${time}`,
        stack: ["Next.js", "NestJS", "PostgreSQL", "Prisma", "Gemini API", "TailwindCSS"]
      },
      marketingAnalysis: {
        channels: ["LinkedIn outreach", "Founder communities", "Reddit niche communities", "SEO landing page", "Direct interviews"],
        strategy: `Position ${opportunity.idea} around one urgent pain point. Talk to 10 target users, publish a simple demo, and convert the best feedback into a paid pilot offer.`
      },
      financeAnalysis: {
        revenueModel: "Freemium or low-ticket subscription with paid setup/support for early customers.",
        pricing: "Start with ₹499-₹1,999 per month or a ₹2,999-₹9,999 pilot depending on customer value.",
        startupCost: `Keep initial cost near ₹${budget} by using free tiers, manual operations, and a simple landing page before paid infrastructure.`
      },
      roadmap: {
        weeks: [
          {
            week: 1,
            tasks: ["Interview target users", "Define the narrow MVP workflow", "Create landing page copy", "Map core data and screens"],
            deliverables: ["Validated problem statement", "MVP feature list", "Landing page draft"],
            estimatedTime: time
          },
          {
            week: 2,
            tasks: ["Build authentication and profile flow", "Create the main opportunity workflow", "Connect database models", "Add basic analytics"],
            deliverables: ["Working private MVP", "Stored user data", "Clickable core flow"],
            estimatedTime: time
          },
          {
            week: 3,
            tasks: ["Integrate AI generation", "Add report output", "Polish UI states", "Test with 3 early users"],
            deliverables: ["AI-powered report flow", "Feedback notes", "Bug list"],
            estimatedTime: time
          },
          {
            week: 4,
            tasks: ["Ship public beta", "Run outreach campaign", "Add payment waitlist or manual checkout", "Measure activation"],
            deliverables: ["Public MVP", "First users", "Pricing validation"],
            estimatedTime: time
          }
        ]
      }
    };
  }

  private opportunityInclude() {
    return {
      research: true,
      competitors: true,
      validation: true,
      gaps: true,
      founderFit: true
    };
  }

  private hasIntelligence(opportunity: {
    research: unknown;
    validation: unknown;
    founderFit: unknown;
    competitors: unknown[];
    gaps: unknown[];
  }) {
    return Boolean(
      opportunity.research &&
        opportunity.validation &&
        opportunity.founderFit &&
        opportunity.competitors.length > 0 &&
        opportunity.gaps.length > 0
    );
  }
}
