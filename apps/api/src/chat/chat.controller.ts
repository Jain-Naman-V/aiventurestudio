import { Body, Controller, Get, Param, Post, Query, Req, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { JwtUser } from "../auth/jwt.strategy";
import { ChatService } from "./chat.service";
import { CompareVersionsQueryDto, SendChatDto } from "./chat.dto";

type AuthedRequest = Request & { user: JwtUser };

@UseGuards(JwtAuthGuard)
@Controller("api/chat")
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Post()
  send(@Req() req: AuthedRequest, @Body() dto: SendChatDto) {
    return this.chatService.send(req.user.userId, req.user.email, dto.opportunityId, dto.message);
  }

  @Get(":opportunityId")
  history(@Req() req: AuthedRequest, @Param("opportunityId") opportunityId: string) {
    return this.chatService.history(req.user.userId, opportunityId);
  }

  @Get(":opportunityId/changes")
  changes(@Param("opportunityId") opportunityId: string) {
    return this.chatService.pendingChanges(opportunityId);
  }

  @Get(":opportunityId/versions")
  versions(@Param("opportunityId") opportunityId: string) {
    return this.chatService.versions(opportunityId);
  }

  @Get(":opportunityId/compare")
  compare(@Param("opportunityId") opportunityId: string, @Query() query: CompareVersionsQueryDto) {
    return this.chatService.compare(opportunityId, query.a, query.b);
  }

  @Post("changes/:id/apply")
  apply(@Param("id") id: string) {
    return this.chatService.apply(id);
  }

  @Post("changes/:id/reject")
  reject(@Param("id") id: string) {
    return this.chatService.reject(id);
  }
}

