import { Module } from "@nestjs/common";
import { AgentsModule } from "../agents/agents.module";
import { OpportunitiesModule } from "../opportunities/opportunities.module";
import { RoadmapModule } from "../roadmap/roadmap.module";
import { VentureIntelligenceOrchestrator } from "./venture-intelligence.orchestrator";
import { VentureOrchestrator } from "./venture.orchestrator";

@Module({
  imports: [AgentsModule, OpportunitiesModule, RoadmapModule],
  providers: [VentureOrchestrator, VentureIntelligenceOrchestrator],
  exports: [VentureOrchestrator, VentureIntelligenceOrchestrator]
})
export class OrchestratorModule {}
