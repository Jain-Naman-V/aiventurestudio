import { IsBoolean, IsIn, IsObject, IsOptional, IsString } from "class-validator";

export class UpdateBlueprintDto {
  @IsObject()
  summary!: Record<string, unknown>;
}

export class ApproveSectionDto {
  @IsString()
  section!: string;

  @IsBoolean()
  approved!: boolean;
}

export class GenerateArtifactDto {
  @IsIn(["prd", "stories", "screens", "database", "apis", "architecture", "sprints"])
  type!: "prd" | "stories" | "screens" | "database" | "apis" | "architecture" | "sprints";
}

export class UpdateArtifactDto {
  @IsIn(["prd", "stories", "screens", "database", "apis", "architecture", "sprints"])
  type!: "prd" | "stories" | "screens" | "database" | "apis" | "architecture" | "sprints";

  @IsObject()
  content!: Record<string, unknown>;

  @IsOptional()
  @IsString()
  note?: string;
}
