import { Body, Controller, Get, Param, Post, Query } from "@nestjs/common";
import { OrderService } from "./order.service";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { createOrderSchema, type CreateOrderInput } from "@eat-clean/shared-types";

@Controller("public/orders")
export class OrderController {
  constructor(private readonly orderService: OrderService) {}

  @Post()
  create(@Body(new ZodValidationPipe(createOrderSchema)) body: CreateOrderInput) {
    return this.orderService.createOrder(body);
  }

  @Get(":orderCode")
  getByCode(@Param("orderCode") orderCode: string, @Query("token") token: string) {
    return this.orderService.getPublicOrder(orderCode, token);
  }
}
