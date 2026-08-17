import { Body, Controller, Get, Param, Patch, Query, UseGuards } from "@nestjs/common";
import type { AdminUser } from "@prisma/client";
import { OrderService } from "./order.service";
import { SessionAuthGuard } from "../../common/guards/session-auth.guard";
import { CurrentAdmin } from "../../common/decorators/current-admin.decorator";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import {
  updateOrderStatusSchema,
  orderFilterSchema,
  type UpdateOrderStatusInput,
  type OrderFilterInput,
} from "@eat-clean/shared-types";

@UseGuards(SessionAuthGuard)
@Controller("admin/orders")
export class OrderAdminController {
  constructor(private readonly orderService: OrderService) {}

  @Get()
  list(@Query(new ZodValidationPipe(orderFilterSchema)) filter: OrderFilterInput) {
    return this.orderService.listOrders(filter);
  }

  @Get(":id")
  detail(@Param("id") id: string) {
    return this.orderService.getOrderById(id);
  }

  @Patch(":id/status")
  updateStatus(
    @Param("id") id: string,
    @Body(new ZodValidationPipe(updateOrderStatusSchema)) body: UpdateOrderStatusInput,
    @CurrentAdmin() admin: AdminUser,
  ) {
    return this.orderService.updateStatus(id, body.status, admin.id, body.reason);
  }
}
