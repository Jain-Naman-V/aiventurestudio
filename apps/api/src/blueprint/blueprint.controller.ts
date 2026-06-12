import { Body, Controller, Get, Param, Patch, Post, Query, Req, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { JwtUser } from "../auth/jwt.strategy";
import { ApproveSectionDto, GenerateArtifactDto, UpdateArtifactDto, UpdateBlueprintDto } from "./blueprint.dto";
import { BlueprintService } from "./blueprint.service";

type AuthedRequest = Request & { user: JwtUser };

@UseGuards(JwtAuthGuard)
@Controller("blueprint")
export class BlueprintController {
  constructor(private readonly blueprintService: BlueprintService) {}

  @Post(":opportunityId/finalize")
  finalize(@Req() req: AuthedRequest, @Param("opportunityId") opportunityId: string) {
    return this.blueprintService.finalize(req.user.userId, opportunityId);
  }

  @Get(":opportunityId")
  workspace(@Req() req: AuthedRequest, @Param("opportunityId") opportunityId: string) {
    return this.blueprintService.workspace(req.user.userId, opportunityId);
  }

  @Patch(":opportunityId")
  updateSummary(@Req() req: AuthedRequest, @Param("opportunityId") opportunityId: string, @Body() dto: UpdateBlueprintDto) {
    return this.blueprintService.updateSummary(req.user.userId, opportunityId, dto.summary);
  }

  @Post(":opportunityId/approve")
  approve(@Req() req: AuthedRequest, @Param("opportunityId") opportunityId: string, @Body() dto: ApproveSectionDto) {
    return this.blueprintService.approve(req.user.userId, opportunityId, dto.section, dto.approved);
  }

  @Post(":opportunityId/generate")
  generate(@Req() req: AuthedRequest, @Param("opportunityId") opportunityId: string, @Body() dto: GenerateArtifactDto) {
    return this.blueprintService.generateArtifact(req.user.userId, opportunityId, dto.type);
  }

  @Patch(":opportunityId/artifact")
  updateArtifact(@Req() req: AuthedRequest, @Param("opportunityId") opportunityId: string, @Body() dto: UpdateArtifactDto) {
    return this.blueprintService.updateArtifact(req.user.userId, opportunityId, dto.type, dto.content, dto.note);
  }

  @Get(":opportunityId/versions")
  versions(@Req() req: AuthedRequest, @Param("opportunityId") opportunityId: string, @Query("type") type?: string) {
    return this.blueprintService.versions(req.user.userId, opportunityId, type);
  }
}
