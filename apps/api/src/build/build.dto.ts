import { IsIn, IsObject, IsOptional, IsString } from "class-validator";

export class GenerateBuildArtifactDto {
  @IsIn(["repository", "frontend", "backend", "databaseMigration", "modules", "tasks", "prompts", "dependencyGraph", "knowledgeBase", "progress"])
  type!: "repository" | "frontend" | "backend" | "databaseMigration" | "modules" | "tasks" | "prompts" | "dependencyGraph" | "knowledgeBase" | "progress";
}

export class AnalyzeImpactDto {
  @IsObject()
  changes!: Record<string, unknown>;
}

export class UpdatePromptDto {
  @IsString()
  promptId!: string;

  @IsObject()
  content!: Record<string, unknown>;

  @IsOptional()
  @IsString()
  title?: string;
}
