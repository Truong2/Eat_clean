import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";

@Injectable()
export class StorefrontConfigService {
  constructor(private readonly prisma: PrismaService) {}

  async getConfig() {
    const config = await this.prisma.storefrontSettings.findUnique({ where: { id: 1 } });
    return (
      config ?? {
        facebookUrl: null,
        zaloUrl: null,
        phone: null,
        storeLocation: "Song Liễu, Bắc Ninh",
        freeDeliveryRadiusKm: 5,
      }
    );
  }
}
