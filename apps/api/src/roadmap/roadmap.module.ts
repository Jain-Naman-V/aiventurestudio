import { Module } from "@nestjs/common";
import { AgentsModule } from "../agents/agents.module";
import { RoadmapService } from "./roadmap.service";

@Module({
  imports: [AgentsModule],
  providers: [RoadmapService],
  exports: [RoadmapService]
})
export class RoadmapModule {}

