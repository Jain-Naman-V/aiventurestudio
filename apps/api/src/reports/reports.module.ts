import { Module } from "@nestjs/common";
import { OrchestratorModule } from "../orchestrator/orchestrator.module";
import { ReportsController } from "./reports.controller";
import { ReportsService } from "./reports.service";

@Module({
  imports: [OrchestratorModule],
  controllers: [ReportsController],
  providers: [ReportsService]
})
export class ReportsModule {}

