import { Module } from "@nestjs/common";
import { AgentsModule } from "../agents/agents.module";
import { OpportunitiesModule } from "../opportunities/opportunities.module";
import { RegenerationModule } from "../regeneration/regeneration.module";
import { UsersModule } from "../users/users.module";
import { ChatController } from "./chat.controller";
import { ChatService } from "./chat.service";

@Module({
  imports: [AgentsModule, UsersModule, OpportunitiesModule, RegenerationModule],
  controllers: [ChatController],
  providers: [ChatService],
  exports: [ChatService]
})
export class ChatModule {}

