import { IsString } from "class-validator";

export class GenerateReportDto {
  @IsString()
  opportunityId!: string;
}

