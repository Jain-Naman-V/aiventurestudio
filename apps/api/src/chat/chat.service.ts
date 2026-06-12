import { Injectable, NotFoundException } from "@nestjs/common";
import { ChatCategory, SuggestedChange, chatAnalysisSchema } from "@aivs/shared";
import { AiJsonService } from "../agents/ai-json.service";
import { OpportunitiesService } from "../opportunities/opportunities.service";
import { PrismaService } from "../prisma/prisma.service";
import { chatAdvisorPrompt } from "../prompts/chat-advisor.prompt";
import { RegenerationService } from "../regeneration/regeneration.service";
import { UsersService } from "../users/users.service";
import { localChangeRequests, localMessages, localVersions } from "./local-chat.store";
import { localOpportunities } from "../opportunities/local-opportunity.store";

@Injectable()
export class ChatService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ai: AiJsonService,
    private readonly users: UsersService,
    private readonly opportunities: OpportunitiesService,
    private readonly regeneration: RegenerationService
  ) {}

  async send(userId: string, email: string, opportunityId: string, message: string) {
    const chat = await this.ensureChat(userId, opportunityId);
    const context = await this.context(userId, email, opportunityId, chat.id, message);
    const analysis = await this.generateAdvisorResponse(context, message);
    const suggestedChanges = analysis.suggestedChanges ?? [];
    const changePayload = this.changePayload(suggestedChanges);

    await this.addMessage(chat.id, "user", message);
    await this.addMessage(chat.id, "assistant", analysis.answer, {
      category: analysis.category,
      suggestedChanges,
      confidence: analysis.confidence
    });

    const changeRequest =
      Object.keys(changePayload).length === 0
        ? null
        : await this.createChangeRequest(opportunityId, changePayload);

    return {
      category: analysis.category,
      answer: analysis.answer,
      suggestedChanges,
      confidence: analysis.confidence,
      changeRequest
    };
  }

  async history(userId: string, opportunityId: string) {
    const chat = await this.prisma.chat
      .findUnique({
        where: { opportunityId_userId: { opportunityId, userId } },
        include: { messages: { orderBy: { createdAt: "asc" } } }
      })
      .catch(() => null);

    if (chat) return chat.messages;
    return localMessages.get(this.localChatId(userId, opportunityId)) ?? [];
  }

  async pendingChanges(opportunityId: string) {
    const dbChanges = await this.prisma.changeRequest
      .findMany({ where: { opportunityId, status: "pending" }, orderBy: { createdAt: "desc" } })
      .catch(() => null);
    return dbChanges ?? (localChangeRequests.get(opportunityId) ?? []).filter((change) => change.status === "pending");
  }

  async reject(changeRequestId: string) {
    const updated = await this.prisma.changeRequest
      .update({ where: { id: changeRequestId }, data: { status: "rejected" } })
      .catch(() => null);
    if (updated) return updated;

    const local = this.findLocalChange(changeRequestId);
    if (!local) throw new NotFoundException("Change request not found");
    local.status = "rejected";
    return local;
  }

  async apply(changeRequestId: string) {
    const changeRequest = await this.prisma.changeRequest.findUnique({ where: { id: changeRequestId } }).catch(() => null);
    const local = changeRequest ? null : this.findLocalChange(changeRequestId);
    const request = changeRequest ?? local;
    if (!request) throw new NotFoundException("Change request not found");

    const updatedOpportunity = await this.updateOpportunityContext(
      request.opportunityId,
      request.changesJson as Record<string, unknown>
    );
    const version = await this.regeneration.createVersion(
      request.opportunityId,
      request.changesJson as Record<string, unknown>
    );

    if (changeRequest) {
      await this.prisma.changeRequest.update({ where: { id: changeRequestId }, data: { status: "applied" } }).catch(() => null);
    } else if (local) {
      local.status = "applied";
      const versions = localVersions.get(local.opportunityId) ?? [];
      versions.push(version as (typeof versions)[number]);
      localVersions.set(local.opportunityId, versions);
    }

    return {
      changeRequest: { ...request, status: "applied" },
      opportunity: updatedOpportunity,
      version,
      notification: `Changes applied. Opportunity context was updated and version ${version.versionNumber} was created.`
    };
  }

  async versions(opportunityId: string) {
    const dbVersions = await this.regeneration.versions(opportunityId);
    return dbVersions.length ? dbVersions : localVersions.get(opportunityId) ?? [];
  }

  async compare(opportunityId: string, a?: string, b?: string) {
    const versions = await this.versions(opportunityId);
    if (versions.length < 2) return { versions, comparison: null };

    const first = a ? versions.find((version) => version.id === a) : versions[versions.length - 2];
    const second = b ? versions.find((version) => version.id === b) : versions[versions.length - 1];
    if (!first || !second) return { versions, comparison: null };
    return { versions, comparison: this.regeneration.compare(first, second) };
  }

  private async context(userId: string, email: string, opportunityId: string, chatId: string, message: string) {
    const [profile, opportunity, chatHistory, pendingChanges, versions] = await Promise.all([
      this.users.findById(userId, email).catch(() => null),
      this.opportunities.getForUser(userId, opportunityId).catch(() => null),
      this.history(userId, opportunityId).catch(() => localMessages.get(chatId) ?? []),
      this.pendingChanges(opportunityId).catch(() => []),
      this.versions(opportunityId).catch(() => [])
    ]);

    const latestReport = opportunity?.reports?.[0] ?? null;
    return {
      currentOpportunity: this.pickOpportunity(opportunity),
      marketResearch: opportunity?.research ?? null,
      competitors: opportunity?.competitors ?? [],
      validation: opportunity?.validation ?? null,
      founderFit: opportunity?.founderFit ?? null,
      roadmap: latestReport?.roadmap ?? null,
      score: opportunity?.score ?? null,
      profile,
      chatHistory: chatHistory.slice(-12).map((item) => ({
        role: item.role,
        content: item.content,
        metadata: item.metadata ?? null
      })),
      previousChanges: pendingChanges.map((change) => ({
        status: change.status,
        changes: change.changesJson
      })),
      previousVersions: versions.slice(-5).map((version) => ({
        versionNumber: version.versionNumber,
        snapshot: version.snapshotJson
      })),
      userQuestion: message
    };
  }

  private async generateAdvisorResponse(context: unknown, message: string) {
    try {
      return await this.ai.completeRoutedJson(
        "chat",
        chatAdvisorPrompt.system,
        chatAdvisorPrompt.user(context),
        chatAnalysisSchema
      );
    } catch {
      return chatAnalysisSchema.parse(this.fallbackAdvisorResponse(context, message));
    }
  }

  private fallbackAdvisorResponse(context: unknown, message: string) {
    const category = this.classify(message);
    const data = context as {
      currentOpportunity?: { idea?: string; description?: string; demandScore?: number; competitionScore?: number; revenueScore?: number };
      score?: number | null;
      competitors?: Array<{ name?: string; pricingModel?: string; targetAudience?: string }>;
      roadmap?: { weeks?: Array<{ week: number; tasks: string[]; estimatedTime: string }> } | null;
      founderFit?: { fitScore?: number; strengths?: string[]; risks?: string[] } | null;
    };
    const idea = data.currentOpportunity?.idea ?? "this startup";
    const score = data.score ?? data.currentOpportunity?.revenueScore ?? 70;
    const competitors = data.competitors?.slice(0, 3).map((item) => item.name).filter(Boolean).join(", ") || "direct niche tools";
    const firstWeek = data.roadmap?.weeks?.[0];
    const suggestedChanges = this.fallbackSuggestedChanges(category, message);

    const answers: Record<ChatCategory, string> = {
      revenue: `For ${idea}, build the revenue model around recurring SaaS plus paid service add-ons:\n\n* Starter: ₹499-₹999/month for solo users.\n* Pro: ₹1,499-₹2,999/month with automation, templates, and priority workflows.\n* Team/Agency: ₹4,999-₹9,999/month for multiple users or client workspaces.\n* Upsells: done-for-you setup, premium templates, analytics reports, and integrations.\n* Positioning: price below broad competitors like ${competitors}, but charge more than generic tools by focusing on the niche workflow.\n\nWith a score near ${score}/100, target 20-30 paying users before expanding features.`,
      pricing: `For ${idea}, start with simple value-based pricing:\n\n* Free trial: 7 days, no forever-free plan unless acquisition is weak.\n* Basic: ₹499/month for core usage.\n* Pro: ₹1,499/month for AI automation and exports.\n* Agency: ₹4,999/month for client/team features.\n* Annual discount: 20% to improve cash flow.\n\nTest pricing with 10-15 prospects. If users save 3+ hours/month, ₹1,499/month is defendable.`,
      mvp: `For ${idea}, the MVP should take about 3-4 weeks if you work 2 hours/day:\n\n* Week 1: landing page, auth, onboarding, and core workflow.\n* Week 2: AI generation/automation and saved outputs.\n* Week 3: dashboard, editing, export/share, and payments waitlist.\n* Week 4: polish, analytics, 10 user tests.\n\nKeep complexity low: ship 3 core features, not a full platform. ${firstWeek ? `Your first roadmap week already points at: ${firstWeek.tasks.slice(0, 2).join(", ")}.` : ""}`,
      technical: `Technically, ${idea} should stay lean:\n\n* Frontend: Next.js + Tailwind for fast iteration.\n* Backend: NestJS or Next API routes for the MVP.\n* Database: Postgres with Prisma.\n* AI layer: one structured JSON prompt per workflow.\n* Integrations: add only 1-2 high-value integrations after validation.\n\nMain risk is prompt reliability, not infrastructure. Add schema validation, retries, and fallback outputs from day one.`,
      investors: `For ${idea}, do not start with VCs yet.\n\nRecommended investor path:\n\n* Bootstrap first until 10-20 paying users.\n* Angel investors if early customers show repeat usage.\n* Accelerator if you need distribution, mentorship, or credibility.\n* Pre-seed only after revenue or strong waitlist traction.\n* Avoid VC unless the market can support a ₹50Cr+ outcome.\n\nWith a score around ${score}/100, investors will want proof of demand before a serious round.`,
      competitors: `Compare ${idea} against ${competitors}:\n\n* Broad competitors win on brand and feature depth.\n* Your advantage should be niche focus, faster setup, and workflow-specific AI.\n* Avoid competing on feature count.\n* Compete on outcome: time saved, revenue generated, or fewer manual steps.\n* Add one differentiator competitors lack, such as niche templates, local pricing, or guided automation.\n\nUse competitor pricing as the ceiling, then enter 20-40% lower for the MVP.`,
      marketing: `For ${idea}, use a narrow go-to-market motion:\n\n* Pick one buyer segment first.\n* Publish 10 use-case posts showing before/after workflows.\n* Offer a 15-minute setup audit as the lead magnet.\n* Use LinkedIn, niche communities, and founder-led demos.\n* Convert early users with a 7-day pilot and clear ROI claim.\n\nTrack activation, not just signups. A good first target is 30 demos and 5 paid conversions.`,
      growth: `Growth for ${idea} should come from repeatable niche acquisition:\n\n* Create templates users can share publicly.\n* Add referral credits after the first 10 customers.\n* Build SEO pages for high-intent niche problems.\n* Turn customer outputs into case studies.\n* Add integrations only when users request them repeatedly.\n\nYour first growth goal: 100 qualified leads, 20 trials, 5 paid users.`,
      fundraising: `Fundraising for ${idea} should wait until traction is visible:\n\n* Stage 1: bootstrap MVP and charge early users.\n* Stage 2: angel checks after 10-20 paid customers.\n* Stage 3: accelerator or pre-seed after strong retention.\n* Skip VC until the product shows a large market and fast growth.\n\nRaise only if capital speeds distribution or data access. Otherwise revenue is the best funding source.`,
      roadmap: `Roadmap recommendation for ${idea}:\n\n* Week 1: validate the segment and build the core workflow.\n* Week 2: add AI output generation and saved history.\n* Week 3: add sharing/export and onboarding polish.\n* Week 4: launch to 10-20 users and measure conversion.\n\nDo not add advanced analytics, team permissions, or integrations until users pay for the first workflow.`,
      "founder-fit": `Founder fit for ${idea} looks strongest if your current skills match the first workflow:\n\n* Fit score: ${data.founderFit?.fitScore ?? "not yet scored"}.\n* Strengths: ${(data.founderFit?.strengths ?? ["technical execution", "fast MVP building"]).slice(0, 2).join(", ")}.\n* Risks: ${(data.founderFit?.risks ?? ["customer discovery", "distribution"]).slice(0, 2).join(", ")}.\n\nYour best next move is 5 buyer calls before adding more product scope.`,
      general: `For ${idea}, the highest-leverage next step is to narrow the buyer and prove willingness to pay:\n\n* Define one customer segment.\n* Package one painful workflow.\n* Build a 3-feature MVP.\n* Run 10 discovery calls.\n* Ask for paid pilots, not just feedback.\n\nGiven the current score near ${score}/100, move quickly but keep the first release tightly scoped.`
    };

    const answer = this.includeSecondaryQuestionAdvice(answers[category], category, message, idea);

    return {
      category,
      answer,
      suggestedChanges,
      confidence: 0.74
    };
  }

  private classify(message: string): ChatCategory {
    const lower = message.toLowerCase();
    if (lower.includes("revenue") || lower.includes("monet") || lower.includes("earn") || lower.includes("make more money")) return "revenue";
    if (lower.includes("price") || lower.includes("pricing") || lower.includes("plan")) return "pricing";
    if (lower.includes("mvp") || lower.includes("build time") || lower.includes("timeline") || lower.includes("feature")) return "mvp";
    if (lower.includes("tech") || lower.includes("stack") || lower.includes("architecture") || lower.includes("complex")) return "technical";
    if (lower.includes("investor") || lower.includes("angel") || lower.includes("vc")) return "investors";
    if (lower.includes("fundraising") || lower.includes("raise") || lower.includes("funding")) return "fundraising";
    if (lower.includes("competitor") || lower.includes("competition")) return "competitors";
    if (lower.includes("marketing") || lower.includes("positioning") || lower.includes("channel")) return "marketing";
    if (lower.includes("growth") || lower.includes("scale")) return "growth";
    if (lower.includes("roadmap") || lower.includes("week")) return "roadmap";
    if (lower.includes("founder") || lower.includes("fit") || lower.includes("skill")) return "founder-fit";
    return "general";
  }

  private fallbackSuggestedChanges(category: ChatCategory, message: string): SuggestedChange[] {
    const lower = message.toLowerCase();
    const isInvestorTargetQuestion =
      (lower.includes("investor") || lower.includes("angel") || lower.includes("vc")) &&
      (lower.includes("should i target") || lower.includes("investors should i target") || lower.includes("what investors"));
    const explicitlyChanging =
      lower.includes("change") ||
      lower.includes("update") ||
      lower.includes("pivot") ||
      lower.includes("replace") ||
      (lower.includes("target") && !isInvestorTargetQuestion);
    if (!explicitlyChanging) return [];

    if (lower.includes("freelancer")) {
      return [{ field: "targetAudience", proposedValue: "Freelancers", reason: "Founder requested a freelancer-focused direction." }];
    }
    if (category === "pricing" || category === "revenue") {
      return [{ field: "pricing", proposedValue: message, reason: "Founder requested pricing or monetization changes." }];
    }
    if (category === "mvp") {
      return [{ field: "mvpScope", proposedValue: message, reason: "Founder requested an MVP scope or timeline change." }];
    }
    return [{ field: "requestedUpdate", proposedValue: message, reason: "Founder asked to update the opportunity." }];
  }

  private changePayload(suggestedChanges: SuggestedChange[]) {
    return suggestedChanges.reduce<Record<string, unknown>>((payload, change) => {
      payload[change.field] = change.proposedValue;
      return payload;
    }, {});
  }

  private includeSecondaryQuestionAdvice(answer: string, category: ChatCategory, message: string, idea: string) {
    const lower = message.toLowerCase();
    const asksMvp = lower.includes("mvp") || lower.includes("build time") || lower.includes("timeline");
    const asksInvestors = lower.includes("investor") || lower.includes("angel") || lower.includes("vc") || lower.includes("funding");

    if (category === "mvp" && asksInvestors) {
      return `${answer}\n\nInvestor target for ${idea}:\n\n* Bootstrap until the MVP has 5-10 active users.\n* Angel investors after 3-5 paid pilots.\n* Accelerator if you need distribution help.\n* Avoid VC until retention and revenue are proven.`;
    }

    if ((category === "investors" || category === "fundraising") && asksMvp) {
      return `${answer}\n\nMVP estimate for ${idea}:\n\n* Timeline: 3-4 weeks at 2 hours/day.\n* Complexity: low to medium.\n* Features: onboarding, one core workflow, AI output, saved history, and basic sharing/export.`;
    }

    return answer;
  }

  private pickOpportunity(opportunity: Awaited<ReturnType<OpportunitiesService["getForUser"]>> | null) {
    if (!opportunity) return null;
    return {
      id: opportunity.id,
      idea: opportunity.idea,
      description: opportunity.description,
      demandScore: opportunity.demandScore,
      competitionScore: opportunity.competitionScore,
      revenueScore: opportunity.revenueScore,
      score: opportunity.score
    };
  }

  private async ensureChat(userId: string, opportunityId: string) {
    const chat = await this.prisma.chat
      .upsert({
        where: { opportunityId_userId: { opportunityId, userId } },
        update: {},
        create: { opportunityId, userId }
      })
      .catch(() => null);

    return chat ?? { id: this.localChatId(userId, opportunityId), opportunityId, userId, createdAt: new Date() };
  }

  private async addMessage(chatId: string, role: "user" | "assistant", content: string, metadata?: Record<string, unknown>) {
    const created = await this.prisma.chatMessage
      .create({ data: { chatId, role, content, metadata: metadata as never } })
      .catch(() => null);
    if (created) return created;

    const messages = localMessages.get(chatId) ?? [];
    messages.push({ id: `local-message-${Date.now()}-${messages.length}`, role, content, metadata, createdAt: new Date() });
    localMessages.set(chatId, messages);
    return messages[messages.length - 1];
  }

  private async createChangeRequest(opportunityId: string, changes: Record<string, unknown>) {
    const created = await this.prisma.changeRequest
      .create({ data: { opportunityId, changesJson: changes as never } })
      .catch(() => null);
    if (created) return created;

    const list = localChangeRequests.get(opportunityId) ?? [];
    const change = {
      id: `local-change-${Date.now()}`,
      opportunityId,
      changesJson: changes,
      status: "pending" as const,
      createdAt: new Date()
    };
    list.unshift(change);
    localChangeRequests.set(opportunityId, list);
    return change;
  }

  private async updateOpportunityContext(opportunityId: string, changes: Record<string, unknown>) {
    const opportunity = await this.prisma.opportunity.findUnique({ where: { id: opportunityId } }).catch(() => null);
    if (!opportunity) return this.updateLocalOpportunityContext(opportunityId, changes);

    const description = this.updatedDescription(opportunity.description, changes);
    const scoreDelta = Math.min(8, Object.keys(changes).length * 2);
    const data: { idea?: string; description: string; score: number; revenueScore?: number } = {
      description,
      score: Math.min(100, opportunity.score + scoreDelta)
    };

    const idea = this.stringChange(changes.idea ?? changes.product ?? changes.businessModel);
    if (idea && idea.length <= 120) data.idea = idea;

    if (changes.pricing || changes.price || changes.revenueModel) {
      data.revenueScore = Math.min(100, opportunity.revenueScore + 3);
    }

    return this.prisma.opportunity.update({ where: { id: opportunityId }, data }).catch(() => this.updateLocalOpportunityContext(opportunityId, changes));
  }

  private updateLocalOpportunityContext(opportunityId: string, changes: Record<string, unknown>) {
    for (const [userId, opportunities] of localOpportunities.entries()) {
      const index = opportunities.findIndex((item) => item.id === opportunityId);
      if (index === -1) continue;

      const current = opportunities[index];
      const next = {
        ...current,
        description: this.updatedDescription(current.description, changes),
        score: Math.min(100, current.score + Math.min(8, Object.keys(changes).length * 2)),
        revenueScore: changes.pricing || changes.price || changes.revenueModel ? Math.min(100, current.revenueScore + 3) : current.revenueScore
      };
      opportunities[index] = next;
      localOpportunities.set(userId, opportunities);
      return next;
    }
    return null;
  }

  private updatedDescription(description: string, changes: Record<string, unknown>) {
    const entries = Object.entries(changes);
    if (!entries.length) return description;

    const summary = entries
      .map(([key, value]) => `${key}: ${this.stringChange(value) ?? JSON.stringify(value)}`)
      .join("; ");
    const marker = "Applied Copilot context:";
    const base = description.includes(marker) ? description.split(marker)[0].trim() : description;
    return `${base}\n\n${marker} ${summary}`;
  }

  private stringChange(value: unknown) {
    if (typeof value === "string") return value;
    if (typeof value === "number" || typeof value === "boolean") return String(value);
    return null;
  }

  private localChatId(userId: string, opportunityId: string) {
    return `local-chat-${userId}-${opportunityId}`;
  }

  private findLocalChange(changeRequestId: string) {
    for (const list of localChangeRequests.values()) {
      const change = list.find((item) => item.id === changeRequestId);
      if (change) return change;
    }
    return null;
  }
}
