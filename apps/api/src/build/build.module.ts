import { Module } from "@nestjs/common";
import { PrismaModule } from "../prisma/prisma.module";
import { BuildController } from "./build.controller";
import { BuildReadinessService } from "./build-readiness.service";
import { BuildService } from "./build.service";

@Module({
  imports: [PrismaModule],
  controllers: [BuildController],
  providers: [BuildReadinessService, BuildService]
})
export class BuildModule {}
