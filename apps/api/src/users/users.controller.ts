import { Body, Controller, Get, Post, Req, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { JwtUser } from "../auth/jwt.strategy";
import { UpsertProfileDto } from "./users.dto";
import { UsersService } from "./users.service";

type AuthedRequest = Request & { user: JwtUser };

@UseGuards(JwtAuthGuard)
@Controller("profile")
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get("me")
  me(@Req() req: AuthedRequest) {
    return this.usersService.findById(req.user.userId, req.user.email);
  }

  @Post()
  upsert(@Req() req: AuthedRequest, @Body() dto: UpsertProfileDto) {
    return this.usersService.updateProfile(req.user.userId, dto);
  }
}
