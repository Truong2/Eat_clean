import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import type { Observable } from "rxjs";
import { map } from "rxjs/operators";

/**
 * Prisma trả field kiểu Decimal (giá, subtotal, unitPrice, lineTotal, amount...) dưới dạng
 * instance Decimal.js — JSON.stringify sẽ serialize thành STRING (Decimal có .toJSON() riêng),
 * không phải number. FE code tính toán/format số trực tiếp trên các field này (vd `.toLocaleString()`),
 * nên nếu để nguyên sẽ lỗi runtime âm thầm. Interceptor này duyệt đệ quy response, convert
 * mọi Decimal -> number TRƯỚC khi Express serialize JSON. Áp dụng global 1 lần trong main.ts,
 * không cần sửa từng service.
 */
function transform(value: unknown): unknown {
  if (value instanceof Prisma.Decimal) return value.toNumber();
  if (Array.isArray(value)) return value.map(transform);
  if (value instanceof Date) return value;
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, v] of Object.entries(value)) out[key] = transform(v);
    return out;
  }
  return value;
}

@Injectable()
export class TransformDecimalInterceptor implements NestInterceptor {
  intercept(_context: ExecutionContext, next: CallHandler): Observable<unknown> {
    return next.handle().pipe(map((data) => transform(data)));
  }
}
