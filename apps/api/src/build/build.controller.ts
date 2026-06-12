import { Body, Controller, Get, Param, Patch, Post, Query, Req, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { JwtUser } from "../auth/jwt.strategy";
import { AnalyzeImpactDto, GenerateBuildArtifactDto, UpdatePromptDto } from "./build.dto";
import { BuildService } from "./build.service";

type AuthedRequest = Request & { user: JwtUser };

@UseGuards(JwtAuthGuard)
@Controller("build")
export class BuildController {
  constructor(private readonly buildService: BuildService) {}

  @Get(":opportunityId")
  workspace(@Req() req: AuthedRequest, @Param("opportunityId") opportunityId: string) {
    return this.buildService.workspace(req.user.userId, opportunityId);
  }

  @Get(":opportunityId/readiness")
  readiness(@Req() req: AuthedRequest, @Param("opportunityId") opportunityId: string) {
    return this.buildService.readiness(req.user.userId, opportunityId);
  }

  @Post(":opportunityId/generate")
  generate(@Req() req: AuthedRequest, @Param("opportunityId") opportunityId: string, @Body() dto: GenerateBuildArtifactDto) {
    return this.buildService.generate(req.user.userId, opportunityId, dto.type);
  }

  @Post(":opportunityId/generate-all")
  generateAll(@Req() req: AuthedRequest, @Param("opportunityId") opportunityId: string) {
    return this.buildService.generateAll(req.user.userId, opportunityId);
  }

  @Post(":opportunityId/impact")
  impact(@Req() req: AuthedRequest, @Param("opportunityId") opportunityId: string, @Body() dto: AnalyzeImpactDto) {
    return this.buildService.impact(req.user.userId, opportunityId, dto.changes);
  }

  @Patch(":opportunityId/prompt")
  updatePrompt(@Req() req: AuthedRequest, @Param("opportunityId") opportunityId: string, @Body() dto: UpdatePromptDto) {
    return this.buildService.updatePrompt(req.user.userId, opportunityId, dto.promptId, dto.content, dto.title);
  }

  @Get(":opportunityId/prompt-versions")
  promptVersions(@Req() req: AuthedRequest, @Param("opportunityId") opportunityId: string, @Query("promptId") promptId?: string) {
    return this.buildService.promptVersions(req.user.userId, opportunityId, promptId);
  }
}
