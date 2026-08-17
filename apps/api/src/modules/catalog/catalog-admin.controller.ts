import { Body, Controller, Get, Param, Patch, Post, Put, UseGuards } from "@nestjs/common";
import { CatalogService } from "./catalog.service";
import { SessionAuthGuard } from "../../common/guards/session-auth.guard";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import {
  createProductSchema,
  updateProductSchema,
  upsertSellOptionsSchema,
  updateAvailabilitySchema,
  type CreateProductInput,
  type UpdateProductInput,
  type UpsertSellOptionsInput,
  type UpdateAvailabilityInput,
} from "@eat-clean/shared-types";

@UseGuards(SessionAuthGuard)
@Controller("admin/products")
export class CatalogAdminController {
  constructor(private readonly catalogService: CatalogService) {}

  @Get(":id")
  detail(@Param("id") id: string) {
    return this.catalogService.getAdminProductDetail(id);
  }

  @Post()
  create(@Body(new ZodValidationPipe(createProductSchema)) body: CreateProductInput) {
    return this.catalogService.createProduct(body);
  }

  @Put(":id")
  update(@Param("id") id: string, @Body(new ZodValidationPipe(updateProductSchema)) body: UpdateProductInput) {
    return this.catalogService.updateProduct(id, body);
  }

  @Put(":id/sell-options")
  upsertSellOptions(
    @Param("id") id: string,
    @Body(new ZodValidationPipe(upsertSellOptionsSchema)) body: UpsertSellOptionsInput,
  ) {
    return this.catalogService.upsertSellOptions(id, body);
  }

  @Patch(":id/availability")
  updateAvailability(
    @Param("id") id: string,
    @Body(new ZodValidationPipe(updateAvailabilitySchema)) body: UpdateAvailabilityInput,
  ) {
    return this.catalogService.updateAvailability(id, body);
  }
}
