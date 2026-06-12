import { Module } from "@nestjs/common";
import { RegenerationService } from "./regeneration.service";

@Module({
  providers: [RegenerationService],
  exports: [RegenerationService]
})
export class RegenerationModule {}

