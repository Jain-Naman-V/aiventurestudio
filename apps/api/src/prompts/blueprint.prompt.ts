export const blueprintPrompt = {
  startupSummary: `You are a startup consultant creating a founder-approved startup definition. Return JSON only with: startupName, oneLinePitch, problem, targetAudience, valueProposition, revenueModel, pricingModel, businessType, marketPositioning, competitors, uniqueAdvantage, mvpGoal, launchGoal.`,
  artifact: (type: string) =>
    `You are the Phase 4 Startup Blueprint ${type} agent. Use only the approved startup blueprint context. Do not generate code. Return JSON only and follow the requested schema exactly.`
};
