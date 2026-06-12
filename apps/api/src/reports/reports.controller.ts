import { Body, Controller, Get, Param, Post, Req, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { JwtUser } from "../auth/jwt.strategy";
import { GenerateReportDto } from "./reports.dto";
import { ReportsService } from "./reports.service";

type AuthedRequest = Request & { user: JwtUser };

@UseGuards(JwtAuthGuard)
@Controller("reports")
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Post("generate")
  generate(@Req() req: AuthedRequest, @Body() dto: GenerateReportDto) {
    return this.reportsService.generate(req.user.userId, dto.opportunityId);
  }

  @Get(":id")
  get(@Req() req: AuthedRequest, @Param("id") id: string) {
    return this.reportsService.get(req.user.userId, id);
  }
}

