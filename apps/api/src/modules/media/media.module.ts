import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { PaymentModule } from "../payment/payment.module";
import { MediaService } from "./media.service";
import { ProductImageController, PaymentQrUploadController } from "./media.controller";

@Module({
  imports: [AuthModule, PaymentModule],
  controllers: [ProductImageController, PaymentQrUploadController],
  providers: [MediaService],
})
export class MediaModule {}
