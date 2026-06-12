import { Injectable } from "@nestjs/common";
import { buildReadinessSchema } from "@aivs/shared";
import { PrismaService } from "../prisma/prisma.service";

const requiredSections = [
  ["PRD", "pRD"],
  ["User Stories", "userStory"],
  ["Screens", "screenPlan"],
  ["Database Schema", "databaseSchema"],
  ["API Design", "apiDesign"],
  ["Architecture", "architecturePlan"],
  ["Sprint Plan", "sprintPlan"]
] as const;

@Injectable()
export class BuildReadinessService {
  constructor(private readonly prisma: PrismaService) {}

  async validate(opportunityId: string) {
    const missingSections: string[] = [];
    const completedSections: string[] = [];

    const blueprint = await this.prisma.startupBlueprint.findUnique({ where: { opportunityId } });
    if (!blueprint?.locked) missingSections.push("Locked Approved Blueprint");
    else completedSections.push("Locked Approved Blueprint");

    for (const [label, delegate] of requiredSections) {
      const record = await this.findArtifact(delegate, opportunityId);
      if (record) completedSections.push(label);
      else missingSections.push(label);
    }

    return buildReadinessSchema.parse({
      ready: missingSections.length === 0,
      missingSections,
      completedSections,
      message: missingSections.length ? "Build Not Ready" : "Build Ready"
    });
  }

  private findArtifact(delegate: (typeof requiredSections)[number][1], opportunityId: string) {
    switch (delegate) {
      case "pRD":
        return this.prisma.pRD.findUnique({ where: { opportunityId } });
      case "userStory":
        return this.prisma.userStory.findUnique({ where: { opportunityId } });
      case "screenPlan":
        return this.prisma.screenPlan.findUnique({ where: { opportunityId } });
      case "databaseSchema":
        return this.prisma.databaseSchema.findUnique({ where: { opportunityId } });
      case "apiDesign":
        return this.prisma.apiDesign.findUnique({ where: { opportunityId } });
      case "architecturePlan":
        return this.prisma.architecturePlan.findUnique({ where: { opportunityId } });
      case "sprintPlan":
        return this.prisma.sprintPlan.findUnique({ where: { opportunityId } });
    }
  }
}
