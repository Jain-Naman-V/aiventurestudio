import { Module } from "@nestjs/common";
import { PrismaModule } from "../prisma/prisma.module";
import { ProductBuilderController } from "./product-builder.controller";
import { ProductBuilderService } from "./product-builder.service";

@Module({
  imports: [PrismaModule],
  controllers: [ProductBuilderController],
  providers: [ProductBuilderService]
})
export class ProductBuilderModule {}
