import { ArrayMinSize, IsArray, IsInt, IsOptional, IsString, Min } from "class-validator";

export class UpsertProfileDto {
  @IsString()
  name!: string;

  @IsArray()
  @ArrayMinSize(1)
  @IsString({ each: true })
  skills!: string[];

  @IsInt()
  @Min(0)
  budget!: number;

  @IsString()
  availableTime!: string;

  @IsString()
  goal!: string;

  @IsOptional()
  @IsString()
  experienceLevel?: string;

  @IsOptional()
  @IsString()
  industryInterest?: string;

  @IsOptional()
  @IsString()
  riskAppetite?: string;

  @IsOptional()
  @IsString()
  businessType?: string;

  @IsOptional()
  @IsString()
  revenueGoal?: string;

  @IsOptional()
  @IsString()
  teamSize?: string;

  @IsOptional()
  @IsString()
  location?: string;
}
