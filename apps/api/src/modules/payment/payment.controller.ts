import { Controller, Get, Param, Post, UseGuards } from "@nestjs/common";
import type { AdminUser } from "@prisma/client";
import { PaymentService } from "./payment.service";
import { SessionAuthGuard } from "../../common/guards/session-auth.guard";
import { CurrentAdmin } from "../../common/decorators/current-admin.decorator";

@UseGuards(SessionAuthGuard)
@Controller("admin/payment-settings/qr")
export class PaymentQrAdminController {
  constructor(private readonly paymentService: PaymentService) {}

  @Get()
  getActive() {
    return this.paymentService.getActiveQrConfig();
  }
}

@UseGuards(SessionAuthGuard)
@Controller("admin/orders")
export class PaymentOrderAdminController {
  constructor(private readonly paymentService: PaymentService) {}

  @Post(":orderId/payment/confirm")
  confirm(@Param("orderId") orderId: string, @CurrentAdmin() admin: AdminUser) {
    return this.paymentService.confirmPayment(orderId, admin.id);
  }
}
