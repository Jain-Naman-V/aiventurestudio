import { Body, Controller, Get, Param, Post, Query, Req, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { JwtUser } from "../auth/jwt.strategy";
import { RegenerateComponentDto, SubmitFeedbackDto } from "./product-builder.dto";
import { ProductBuilderService } from "./product-builder.service";

type AuthedRequest = Request & { user: JwtUser };

@UseGuards(JwtAuthGuard)
@Controller("product-builder")
export class ProductBuilderController {
  constructor(private readonly productBuilder: ProductBuilderService) {}

  @Get(":opportunityId")
  dashboard(@Req() req: AuthedRequest, @Param("opportunityId") opportunityId: string) {
    return this.productBuilder.dashboard(req.user.userId, opportunityId);
  }

  @Post(":opportunityId/modules/:moduleId/generate")
  generateModule(@Req() req: AuthedRequest, @Param("opportunityId") opportunityId: string, @Param("moduleId") moduleId: string) {
    return this.productBuilder.generateModule(req.user.userId, opportunityId, moduleId);
  }

  @Post(":opportunityId/generated/:generatedModuleId/qa")
  runQa(@Req() req: AuthedRequest, @Param("opportunityId") opportunityId: string, @Param("generatedModuleId") generatedModuleId: string) {
    return this.productBuilder.runQa(req.user.userId, opportunityId, generatedModuleId);
  }

  @Post(":opportunityId/generated/:generatedModuleId/preview")
  preview(@Req() req: AuthedRequest, @Param("opportunityId") opportunityId: string, @Param("generatedModuleId") generatedModuleId: string) {
    return this.productBuilder.createPreview(req.user.userId, opportunityId, generatedModuleId);
  }

  @Post(":opportunityId/generated/:generatedModuleId/feedback")
  feedback(@Req() req: AuthedRequest, @Param("opportunityId") opportunityId: string, @Param("generatedModuleId") generatedModuleId: string, @Body() dto: SubmitFeedbackDto) {
    return this.productBuilder.submitFeedback(req.user.userId, opportunityId, generatedModuleId, dto.message);
  }

  @Post(":opportunityId/feedback/regenerate")
  regenerate(@Req() req: AuthedRequest, @Param("opportunityId") opportunityId: string, @Body() dto: RegenerateComponentDto) {
    return this.productBuilder.regenerateComponent(req.user.userId, opportunityId, dto.feedbackId, dto.componentName);
  }

  @Post(":opportunityId/generated/:generatedModuleId/ui-review")
  uiReview(@Req() req: AuthedRequest, @Param("opportunityId") opportunityId: string, @Param("generatedModuleId") generatedModuleId: string) {
    return this.productBuilder.uiReview(req.user.userId, opportunityId, generatedModuleId);
  }

  @Post(":opportunityId/generated/:generatedModuleId/approve")
  approve(@Req() req: AuthedRequest, @Param("opportunityId") opportunityId: string, @Param("generatedModuleId") generatedModuleId: string) {
    return this.productBuilder.approveModule(req.user.userId, opportunityId, generatedModuleId);
  }

  @Post(":opportunityId/generated/:generatedModuleId/merge")
  merge(@Req() req: AuthedRequest, @Param("opportunityId") opportunityId: string, @Param("generatedModuleId") generatedModuleId: string) {
    return this.productBuilder.mergeModule(req.user.userId, opportunityId, generatedModuleId);
  }

  @Get(":opportunityId/versions")
  versions(@Req() req: AuthedRequest, @Param("opportunityId") opportunityId: string, @Query("generatedModuleId") generatedModuleId?: string) {
    return this.productBuilder.versions(req.user.userId, opportunityId, generatedModuleId);
  }
}
