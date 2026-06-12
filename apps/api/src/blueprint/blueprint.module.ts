import { Module } from "@nestjs/common";
import { AgentsModule } from "../agents/agents.module";
import { PrismaModule } from "../prisma/prisma.module";
import { BlueprintController } from "./blueprint.controller";
import { BlueprintService } from "./blueprint.service";
import { ConsistencyValidatorService } from "./consistency-validator.service";

@Module({
  imports: [PrismaModule, AgentsModule],
  controllers: [BlueprintController],
  providers: [BlueprintService, ConsistencyValidatorService],
  exports: [BlueprintService]
})
export class BlueprintModule {}
