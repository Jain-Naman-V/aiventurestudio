"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.startupReportSchema = exports.roadmapSchema = exports.roadmapWeekSchema = exports.financeAnalysisSchema = exports.marketingAnalysisSchema = exports.ctoAnalysisSchema = exports.ceoAnalysisSchema = exports.opportunitiesSchema = exports.opportunitySchema = exports.userProfileSchema = void 0;
const zod_1 = require("zod");
exports.userProfileSchema = zod_1.z.object({
    name: zod_1.z.string().min(1),
    email: zod_1.z.string().email(),
    skills: zod_1.z.array(zod_1.z.string().min(1)).min(1),
    budget: zod_1.z.number().nonnegative(),
    availableTime: zod_1.z.string().min(1),
    goal: zod_1.z.string().min(1)
});
exports.opportunitySchema = zod_1.z.object({
    id: zod_1.z.string().optional(),
    idea: zod_1.z.string().min(1),
    description: zod_1.z.string().min(1),
    demandScore: zod_1.z.number().int().min(0).max(100),
    competitionScore: zod_1.z.number().int().min(0).max(100),
    revenueScore: zod_1.z.number().int().min(0).max(100),
    overallScore: zod_1.z.number().int().min(0).max(100)
});
exports.opportunitiesSchema = zod_1.z.object({
    opportunities: zod_1.z.array(exports.opportunitySchema).length(5)
});
exports.ceoAnalysisSchema = zod_1.z.object({
    marketPotential: zod_1.z.string().min(1),
    recommendation: zod_1.z.string().min(1)
});
exports.ctoAnalysisSchema = zod_1.z.object({
    complexity: zod_1.z.string().min(1),
    timeline: zod_1.z.string().min(1),
    stack: zod_1.z.array(zod_1.z.string().min(1)).min(1)
});
exports.marketingAnalysisSchema = zod_1.z.object({
    channels: zod_1.z.array(zod_1.z.string().min(1)).min(1),
    strategy: zod_1.z.string().min(1)
});
exports.financeAnalysisSchema = zod_1.z.object({
    revenueModel: zod_1.z.string().min(1),
    pricing: zod_1.z.string().min(1),
    startupCost: zod_1.z.string().min(1)
});
exports.roadmapWeekSchema = zod_1.z.object({
    week: zod_1.z.number().int().min(1).max(4),
    tasks: zod_1.z.array(zod_1.z.string().min(1)).min(1),
    deliverables: zod_1.z.array(zod_1.z.string().min(1)).min(1),
    estimatedTime: zod_1.z.string().min(1)
});
exports.roadmapSchema = zod_1.z.object({
    weeks: zod_1.z.array(exports.roadmapWeekSchema).length(4)
});
exports.startupReportSchema = zod_1.z.object({
    opportunity: exports.opportunitySchema,
    score: zod_1.z.number().int().min(0).max(100),
    ceoAnalysis: exports.ceoAnalysisSchema,
    ctoAnalysis: exports.ctoAnalysisSchema,
    marketingAnalysis: exports.marketingAnalysisSchema,
    financeAnalysis: exports.financeAnalysisSchema,
    roadmap: exports.roadmapSchema
});
