import { IsObject, IsOptional, IsString } from "class-validator";

export class SendChatDto {
  @IsString()
  opportunityId!: string;

  @IsString()
  message!: string;
}

export class CreateChangeRequestDto {
  @IsString()
  opportunityId!: string;

  @IsObject()
  changes!: Record<string, unknown>;
}

export class CompareVersionsQueryDto {
  @IsOptional()
  @IsString()
  a?: string;

  @IsOptional()
  @IsString()
  b?: string;
}

