import { Controller, Delete, Param, Post, Put, UploadedFile, UseGuards, UseInterceptors } from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import type { AdminUser } from "@prisma/client";
import { MediaService } from "./media.service";
import { PaymentService } from "../payment/payment.service";
import { PrismaService } from "../../prisma/prisma.service";
import { SessionAuthGuard } from "../../common/guards/session-auth.guard";
import { CurrentAdmin } from "../../common/decorators/current-admin.decorator";
import { Errors } from "../../common/errors";

@UseGuards(SessionAuthGuard)
@Controller("admin/products/:productId/images")
export class ProductImageController {
  constructor(
    private readonly mediaService: MediaService,
    private readonly prisma: PrismaService,
  ) {}

  @Post()
  @UseInterceptors(FileInterceptor("file"))
  async upload(@Param("productId") productId: string, @UploadedFile() file: Express.Multer.File) {
    const product = await this.prisma.product.findUnique({ where: { id: productId } });
    if (!product) throw Errors.productNotFound();

    const { objectKey, publicUrl } = await this.mediaService.uploadImage(file, "products");
    const existingCount = await this.prisma.productImage.count({ where: { productId } });

    return this.prisma.productImage.create({
      data: { productId, objectKey, publicUrl, sortOrder: existingCount, isPrimary: existingCount === 0 },
    });
  }

  @Delete(":imageId")
  async remove(@Param("productId") productId: string, @Param("imageId") imageId: string) {
    const image = await this.prisma.productImage.findUnique({ where: { id: imageId } });
    if (!image || image.productId !== productId) throw Errors.productNotFound();

    await this.mediaService.deleteImage(image.objectKey);
    await this.prisma.productImage.delete({ where: { id: imageId } });

    return this.prisma.product.findUnique({
      where: { id: productId },
      include: { images: true, variants: true, packages: true, sellOptions: true },
    });
  }
}

@UseGuards(SessionAuthGuard)
@Controller("admin/payment-settings/qr")
export class PaymentQrUploadController {
  constructor(
    private readonly mediaService: MediaService,
    private readonly paymentService: PaymentService,
  ) {}

  @Put()
  @UseInterceptors(FileInterceptor("file"))
  async updateQr(@UploadedFile() file: Express.Multer.File, @CurrentAdmin() admin: AdminUser) {
    const { objectKey, publicUrl } = await this.mediaService.uploadImage(file, "qr");
    return this.paymentService.activateQrConfig(objectKey, publicUrl, admin.id);
  }
}
