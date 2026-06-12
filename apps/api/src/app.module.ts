import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { AgentsModule } from "./agents/agents.module";
import { AuthModule } from "./auth/auth.module";
import { BlueprintModule } from "./blueprint/blueprint.module";
import { BuildModule } from "./build/build.module";
import { ChatModule } from "./chat/chat.module";
import { OpportunitiesModule } from "./opportunities/opportunities.module";
import { OrchestratorModule } from "./orchestrator/orchestrator.module";
import { PrismaModule } from "./prisma/prisma.module";
import { ProductBuilderModule } from "./product-builder/product-builder.module";
import { ReportsModule } from "./reports/reports.module";
import { RoadmapModule } from "./roadmap/roadmap.module";
import { UsersModule } from "./users/users.module";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuthModule,
    BlueprintModule,
    BuildModule,
    ChatModule,
    UsersModule,
    AgentsModule,
    OpportunitiesModule,
    RoadmapModule,
    ProductBuilderModule,
    OrchestratorModule,
    ReportsModule
  ]
})
export class AppModule {}
