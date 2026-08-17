import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { PaymentService } from "./payment.service";
import { PaymentQrAdminController, PaymentOrderAdminController } from "./payment.controller";

@Module({
  imports: [AuthModule],
  controllers: [PaymentQrAdminController, PaymentOrderAdminController],
  providers: [PaymentService],
  exports: [PaymentService],
})
export class PaymentModule {}
