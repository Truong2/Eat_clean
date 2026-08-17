export class AppError extends Error {
  constructor(
    public readonly code: string,
    public readonly httpStatus: number,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
  }
}

export const Errors = {
  invalidCredentials: () => new AppError("AUTH_001", 401, "Invalid login name or password"),
  sessionExpired: () => new AppError("AUTH_002", 401, "Session expired"),
  validation: (details: unknown) => new AppError("VAL_001", 422, "Validation failed", details),
  emptyCart: () => new AppError("CART_001", 409, "Cart is empty"),
  productNotFound: () => new AppError("PRODUCT_001", 404, "Product not found"),
  sellOptionOutOfStock: (id: string) => new AppError("PRODUCT_002", 409, `Sell option ${id} is out of stock`),
  invalidOptionCombo: () => new AppError("PRODUCT_003", 422, "Invalid variant/package combination"),
  qrNotConfigured: () => new AppError("PAYMENT_001", 409, "No active payment QR configured"),
  paymentAlreadyPaid: () => new AppError("PAYMENT_002", 409, "Payment already confirmed"),
  paymentNotPending: () => new AppError("PAYMENT_003", 409, "Payment is not in PENDING state"),
  orderNotFound: () => new AppError("ORDER_001", 404, "Order not found"),
  orderItemUnavailable: (id: string) => new AppError("ORDER_002", 409, `Sell option ${id} unavailable at checkout`),
  invalidStatusTransition: (from: string, to: string) =>
    new AppError("ORDER_003", 422, `Cannot transition order from ${from} to ${to}`),
  duplicateIdempotencyKey: () => new AppError("ORDER_004", 409, "Order already created for this idempotency key"),
  mediaUploadFailed: () => new AppError("MEDIA_001", 502, "Failed to persist media to object storage"),
} as const;
