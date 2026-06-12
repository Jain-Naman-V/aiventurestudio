import { IsObject, IsOptional, IsString } from "class-validator";

export class SubmitFeedbackDto {
  @IsString()
  message!: string;
}

export class RegenerateComponentDto {
  @IsString()
  feedbackId!: string;

  @IsOptional()
  @IsString()
  componentName?: string;
}

export class UpdateModuleStateDto {
  @IsOptional()
  @IsObject()
  metadata?: Record<string, unknown>;
}
