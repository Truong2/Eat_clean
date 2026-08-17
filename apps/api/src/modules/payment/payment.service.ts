import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { Errors } from "../../common/errors";

@Injectable()
export class PaymentService {
  constructor(private readonly prisma: PrismaService) {}

  async getActiveQrConfig() {
    return this.prisma.paymentQrConfig.findFirst({ where: { isActive: true } });
  }

  /** FR10 — chỉ 1 QR active tại 1 thời điểm; set toàn bộ inactive trước khi tạo bản active mới, trong 1 transaction */
  async activateQrConfig(objectKey: string, imageUrl: string, adminId: string) {
    return this.prisma.$transaction(async (tx) => {
      await tx.paymentQrConfig.updateMany({ where: { isActive: true }, data: { isActive: false } });
      return tx.paymentQrConfig.create({
        data: { objectKey, imageUrl, isActive: true, createdByAdminId: adminId, activatedAt: new Date() },
      });
    });
  }

  /** FR11 — xác nhận thanh toán thủ công, atomic, chặn double-confirm (AC_PAY_003_02) */
  async confirmPayment(orderId: string, adminId: string) {
    return this.prisma.$transaction(async (tx) => {
      const payment = await tx.orderPayment.findUnique({ where: { orderId } });
      if (!payment) throw Errors.orderNotFound();
      if (payment.status === "PAID") throw Errors.paymentAlreadyPaid();
      if (payment.status !== "PENDING") throw Errors.paymentNotPending();

      const updated = await tx.orderPayment.update({
        where: { orderId },
        data: { status: "PAID", confirmedByAdminId: adminId, confirmedAt: new Date() },
      });

      const order = await tx.order.findUniqueOrThrow({ where: { id: orderId } });
      await tx.adminNotification.create({
        data: {
          type: "PAYMENT_CONFIRMED",
          relatedOrderId: orderId,
          title: "Thanh toán đã xác nhận",
          content: `Đơn ${order.orderCode} đã được xác nhận thanh toán`,
        },
      });

      return updated;
    });
  }
}
