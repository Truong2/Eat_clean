import { Injectable } from "@nestjs/common";
import type { OrderStatus } from "@prisma/client";
import { PrismaService } from "../../prisma/prisma.service";
import { Errors } from "../../common/errors";
import { generateOrderCode, generatePublicAccessToken, hashToken } from "./order.utils";
import { assertValidTransition } from "./order.state-machine";
import type { CreateOrderInput, OrderFilterInput } from "@eat-clean/shared-types";

@Injectable()
export class OrderService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * FR12 — Server-authoritative pricing (SRS §11.1, §12 SEC, §13):
   * FE chỉ gửi sellOptionId + quantity. BE luôn đọc lại giá/availability từ DB,
   * KHÔNG bao giờ tin price/name do client gửi lên.
   */
  async createOrder(input: CreateOrderInput) {
    const existing = await this.prisma.order.findUnique({ where: { idempotencyKey: input.idempotencyKey } });
    if (existing) throw Errors.duplicateIdempotencyKey();

    return this.prisma.$transaction(async (tx) => {
      const sellOptionIds = input.items.map((i) => i.sellOptionId);
      const sellOptions = await tx.productSellOption.findMany({
        where: { id: { in: sellOptionIds } },
        include: { product: true, variant: true, package: true },
      });
      const bySellOptionId = new Map(sellOptions.map((so) => [so.id, so]));

      // AC_ORDER_001_02: item nào không hợp lệ/hết hàng thì toàn bộ create order fail
      for (const item of input.items) {
        const so = bySellOptionId.get(item.sellOptionId);
        if (!so) throw Errors.productNotFound();
        if (so.availabilityStatus === "OUT_OF_STOCK") throw Errors.orderItemUnavailable(item.sellOptionId);
      }

      const orderItemsData = input.items.map((item) => {
        const so = bySellOptionId.get(item.sellOptionId)!;
        const lineTotal = so.price.toNumber() * item.quantity;
        return {
          productId: so.productId,
          sellOptionId: so.id,
          productNameSnapshot: so.product.name,
          variantSnapshot: so.variant?.name ?? null,
          packageSnapshot: so.package?.label ?? null,
          unitPrice: so.price,
          quantity: item.quantity,
          lineTotal,
        };
      });
      const subtotal = orderItemsData.reduce((sum, i) => sum + i.lineTotal, 0);

      const publicAccessToken = generatePublicAccessToken();
      const orderCode = await generateOrderCode(tx);
      const activeQr = await tx.paymentQrConfig.findFirst({ where: { isActive: true } });

      const order = await tx.order.create({
        data: {
          orderCode,
          publicAccessTokenHash: hashToken(publicAccessToken),
          customerName: input.customerName,
          phone: input.phone,
          deliveryAddress: input.deliveryAddress,
          note: input.note,
          subtotal,
          orderStatus: "NEW",
          idempotencyKey: input.idempotencyKey,
          items: { create: orderItemsData },
          payment: { create: { amount: subtotal, status: "PENDING", qrConfigId: activeQr?.id } },
          statusHistory: { create: { fromStatus: null, toStatus: "NEW", changedByAdminId: null } },
          notifications: {
            create: {
              type: "NEW_ORDER",
              title: "Đơn hàng mới",
              content: `Đơn ${orderCode} vừa được tạo — ${subtotal.toLocaleString("vi-VN")}đ`,
            },
          },
        },
        include: { items: true, payment: { include: { qrConfig: true } } },
      });

      return { order, publicAccessToken, qrConfig: activeQr };
    });
  }

  async getPublicOrder(orderCode: string, accessToken: string) {
    const order = await this.prisma.order.findUnique({
      where: { orderCode },
      include: { items: true, payment: { include: { qrConfig: true } } },
    });
    if (!order || order.publicAccessTokenHash !== hashToken(accessToken)) {
      throw Errors.orderNotFound();
    }
    return order;
  }

  async listOrders(filter: OrderFilterInput) {
    const where = {
      ...(filter.orderStatus ? { orderStatus: filter.orderStatus } : {}),
      ...(filter.paymentStatus ? { payment: { status: filter.paymentStatus } } : {}),
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.order.findMany({
        where,
        include: { payment: true },
        orderBy: { createdAt: "desc" },
        skip: (filter.page - 1) * filter.pageSize,
        take: filter.pageSize,
      }),
      this.prisma.order.count({ where }),
    ]);
    return { items, total, page: filter.page, pageSize: filter.pageSize };
  }

  async getOrderById(id: string) {
    const order = await this.prisma.order.findUnique({
      where: { id },
      include: { items: true, payment: true, statusHistory: { orderBy: { createdAt: "asc" } } },
    });
    if (!order) throw Errors.orderNotFound();
    return order;
  }

  /** FR13 — mọi transition validate server-side qua order.state-machine.ts, ghi lại order_status_history */
  async updateStatus(orderId: string, to: OrderStatus, adminId: string, reason?: string) {
    return this.prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({ where: { id: orderId } });
      if (!order) throw Errors.orderNotFound();

      assertValidTransition(order.orderStatus, to);

      const updated = await tx.order.update({ where: { id: orderId }, data: { orderStatus: to } });
      await tx.orderStatusHistory.create({
        data: { orderId, fromStatus: order.orderStatus, toStatus: to, changedByAdminId: adminId, reason },
      });
      return updated;
    });
  }
}
