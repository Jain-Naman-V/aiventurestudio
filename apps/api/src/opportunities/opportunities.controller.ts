import { Controller, Get, Param, Post, Req, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { JwtUser } from "../auth/jwt.strategy";
import { OpportunitiesService } from "./opportunities.service";

type AuthedRequest = Request & { user: JwtUser };

@UseGuards(JwtAuthGuard)
@Controller("opportunities")
export class OpportunitiesController {
  constructor(private readonly opportunitiesService: OpportunitiesService) {}

  @Post("generate")
  generate(@Req() req: AuthedRequest) {
    return this.opportunitiesService.generate(req.user.userId);
  }

  @Get()
  list(@Req() req: AuthedRequest) {
    return this.opportunitiesService.list(req.user.userId);
  }

  @Get(":id")
  get(@Req() req: AuthedRequest, @Param("id") id: string) {
    return this.opportunitiesService.getForUser(req.user.userId, id);
  }
}

