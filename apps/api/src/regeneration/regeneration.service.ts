import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { affectedSectionsForChanges } from "./regeneration-map";

@Injectable()
export class RegenerationService {
  constructor(private readonly prisma: PrismaService) {}

  async createVersion(opportunityId: string, changes: Record<string, unknown>) {
    const affectedSections = affectedSectionsForChanges(changes);
    const snapshot = await this.buildSnapshot(opportunityId, changes, affectedSections);
    const nextVersion = await this.nextVersionNumber(opportunityId);

    return this.prisma.reportVersion
      .create({
        data: {
          opportunityId,
          versionNumber: nextVersion,
          snapshotJson: snapshot as never
        }
      })
      .catch(() => ({
        id: `local-version-${Date.now()}`,
        opportunityId,
        versionNumber: nextVersion,
        snapshotJson: snapshot,
        createdAt: new Date()
      }));
  }

  async versions(opportunityId: string) {
    return this.prisma.reportVersion
      .findMany({ where: { opportunityId }, orderBy: { versionNumber: "asc" } })
      .catch(() => []);
  }

  compare(a: { snapshotJson: unknown }, b: { snapshotJson: unknown }) {
    const first = a.snapshotJson as Record<string, unknown>;
    const second = b.snapshotJson as Record<string, unknown>;
    return {
      score: { before: first.score, after: second.score },
      competitors: { before: first.competitors, after: second.competitors },
      roadmap: { before: first.roadmap, after: second.roadmap },
      market: { before: first.research ?? first.validation, after: second.research ?? second.validation },
      founderFit: { before: first.founderFit, after: second.founderFit },
      affectedSections: second.affectedSections ?? []
    };
  }

  private async nextVersionNumber(opportunityId: string) {
    const latest = await this.prisma.reportVersion
      .findFirst({ where: { opportunityId }, orderBy: { versionNumber: "desc" } })
      .catch(() => null);
    return (latest?.versionNumber ?? 0) + 1;
  }

  private async buildSnapshot(opportunityId: string, changes: Record<string, unknown>, affectedSections: string[]) {
    const opportunity = await this.prisma.opportunity
      .findUnique({
        where: { id: opportunityId },
        include: {
          research: true,
          competitors: true,
          validation: true,
          gaps: true,
          founderFit: true,
          reports: { orderBy: { createdAt: "desc" }, take: 1 }
        }
      })
      .catch(() => null);

    const baseScore = opportunity?.score ?? 70;
    const scoreDelta = Math.min(10, Object.keys(changes).length * 3);

    return {
      opportunityId,
      opportunity,
      changes,
      affectedSections,
      score: Math.min(100, baseScore + scoreDelta),
      research: opportunity?.research ?? null,
      competitors: opportunity?.competitors ?? [],
      validation: opportunity?.validation ?? null,
      founderFit: opportunity?.founderFit ?? null,
      roadmap: opportunity?.reports?.[0]?.roadmap ?? null,
      generatedAt: new Date().toISOString()
    };
  }
}
