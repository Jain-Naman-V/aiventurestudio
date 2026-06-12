import { BadRequestException, Injectable } from "@nestjs/common";
import { BlueprintSummary } from "@aivs/shared";

@Injectable()
export class ConsistencyValidatorService {
  validateApprovedBlueprint(blueprint: BlueprintSummary | null | undefined) {
    if (!blueprint) throw new BadRequestException("Approve and lock the startup blueprint before generating this section.");

    const required: Array<keyof BlueprintSummary> = [
      "startupName",
      "problem",
      "targetAudience",
      "valueProposition",
      "revenueModel",
      "pricingModel",
      "mvpGoal",
      "launchGoal"
    ];

    const missing = required.filter((key) => !blueprint[key]);
    if (missing.length) throw new BadRequestException(`Approved blueprint is missing: ${missing.join(", ")}`);
    return blueprint;
  }

  validateArtifactContext(blueprint: BlueprintSummary, artifact: unknown) {
    const text = JSON.stringify(artifact).toLowerCase();
    const checks = [
      blueprint.targetAudience,
      blueprint.revenueModel,
      blueprint.pricingModel,
      blueprint.mvpGoal
    ].filter(Boolean);

    const missingSignals = checks.filter((value) => !text.includes(String(value).slice(0, 24).toLowerCase()));
    return {
      valid: missingSignals.length <= 2,
      warnings: missingSignals.map((value) => `Generated artifact may not strongly reference approved context: ${value}`)
    };
  }
}
