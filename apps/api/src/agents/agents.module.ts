import { Module } from "@nestjs/common";
import { AiJsonService } from "./ai-json.service";
import { CeoAgent } from "./ceo.agent";
import { CompetitorAgent } from "./competitor.agent";
import { CtoAgent } from "./cto.agent";
import { FinanceAgent } from "./finance.agent";
import { FounderFitAgent } from "./founder-fit.agent";
import { GapAgent } from "./gap.agent";
import { MarketingAgent } from "./marketing.agent";
import { ValidationAgent } from "./validation.agent";
import { ResearchService } from "../services/research.service";

@Module({
  providers: [
    AiJsonService,
    ResearchService,
    CeoAgent,
    CtoAgent,
    MarketingAgent,
    FinanceAgent,
    CompetitorAgent,
    ValidationAgent,
    GapAgent,
    FounderFitAgent
  ],
  exports: [
    AiJsonService,
    ResearchService,
    CeoAgent,
    CtoAgent,
    MarketingAgent,
    FinanceAgent,
    CompetitorAgent,
    ValidationAgent,
    GapAgent,
    FounderFitAgent
  ]
})
export class AgentsModule {}
