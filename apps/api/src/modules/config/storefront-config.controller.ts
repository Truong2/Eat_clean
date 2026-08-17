import { Controller, Get } from "@nestjs/common";
import { StorefrontConfigService } from "./storefront-config.service";

@Controller("public/storefront-config")
export class StorefrontConfigController {
  constructor(private readonly configService: StorefrontConfigService) {}

  @Get()
  get() {
    return this.configService.getConfig();
  }
}
