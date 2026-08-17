import { Controller, Get, Param } from "@nestjs/common";
import { CatalogService } from "./catalog.service";

@Controller("public/products")
export class CatalogController {
  constructor(private readonly catalogService: CatalogService) {}

  @Get()
  list() {
    return this.catalogService.listPublicProducts();
  }

  @Get(":slug")
  detail(@Param("slug") slug: string) {
    return this.catalogService.getPublicProductBySlug(slug);
  }
}
