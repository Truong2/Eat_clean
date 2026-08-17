# Backend Foundation — Eat Clean API (`apps/api`, NestJS)

Tham chiếu: SRS §9.3 (BE Architecture), §10 (Database Logical Design), §11 (Runtime Flows), §12 (Security), §13 (FE–BE Contract).

## 1. Layered architecture trong NestJS

```
HTTP Request
  → Controller (@Controller, parse route/param/query, gọi Service)
  → Guard (SessionAuthGuard — chặn request trước khi vào handler nếu route cần Admin)
  → Pipe (ZodValidationPipe — validate + transform request body/query)
  → Service (@Injectable — business rule, state machine, transaction)
  → PrismaService (Repository layer thực chất — Prisma Client)
  → PostgreSQL / Object Storage
  ← Filter (AppExceptionFilter — bắt lỗi, map sang error envelope chuẩn)
```

Quy tắc bắt buộc (SRS §9.3 + §12), áp dụng trong Nest:
- Controller **không chứa business logic** — chỉ gọi `service.method()` và trả kết quả; Nest tự serialize JSON.
- Service **không tin dữ liệu giá/total/availability từ FE** — luôn `PrismaService` đọc lại từ DB (SRS §12 SEC, §13).
- Mọi write cross-entity (create order, confirm payment, đổi order status) nằm trong `prisma.$transaction(...)`.
- Route public và route Admin **tách Controller riêng** dù cùng resource (vd `OrderController` public vs `OrderAdminController`), để `@UseGuards(SessionAuthGuard)` áp rõ ràng ở class-level, không sót route.

## 2. Module map

Mỗi hàng dưới đây = 1 NestJS `Module` (`XxxModule`) chứa `Controller` (có thể 2: public + admin) + `Service` + import `PrismaModule`.

| Module | Trách nhiệm | Entities chính | FR liên quan |
|---|---|---|---|
| `AuthModule` | Admin login/session/route guard | `AdminUser`, `AdminSession` | FR02 |
| `CatalogModule` | Public catalog, product detail, variant/package/sell-option, availability | `Product`, `ProductVariant`, `ProductPackage`, `ProductSellOption`, `ProductImage` | FR03–FR05, FR15–FR18 |
| `OrderModule` | Tạo đơn server-authoritative, list/detail, state machine | `Order`, `OrderItem`, `OrderStatusHistory` | FR12, FR13 |
| `PaymentModule` | QR config, xác nhận thanh toán thủ công | `PaymentQrConfig`, `OrderPayment` | FR09–FR11 |
| `NotificationModule` | In-app notification cho Admin | `AdminNotification` | FR14 |
| `ConfigModule` (đặt tên `StorefrontConfigModule` để tránh trùng `@nestjs/config`) | Storefront contact/delivery config (read-only public) | `StorefrontSettings` | FR19 |
| `MediaModule` | Orchestrate upload lên object storage, lưu metadata | dùng chung `ProductImage`/`PaymentQrConfig` | FR17, FR10 |

`AppModule` import tất cả module trên + `PrismaModule` (`@Global()`, export `PrismaService` để mọi module inject mà không cần import lại):

```ts
// apps/api/src/app.module.ts
import { Module } from "@nestjs/common";
import { PrismaModule } from "./prisma/prisma.module";
import { AuthModule } from "./modules/auth/auth.module";
import { CatalogModule } from "./modules/catalog/catalog.module";
import { OrderModule } from "./modules/order/order.module";
import { PaymentModule } from "./modules/payment/payment.module";
import { NotificationModule } from "./modules/notification/notification.module";
import { StorefrontConfigModule } from "./modules/config/storefront-config.module";
import { MediaModule } from "./modules/media/media.module";

@Module({
  imports: [
    PrismaModule,
    AuthModule,
    CatalogModule,
    OrderModule,
    PaymentModule,
    NotificationModule,
    StorefrontConfigModule,
    MediaModule,
  ],
})
export class AppModule {}
```

## 3. Prisma schema (`apps/api/prisma/schema.prisma`)

Không đổi so với thiết kế trước — độc lập với framework BE, map 1:1 từ SRS §10.1.

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum AvailabilityStatus {
  AVAILABLE
  OUT_OF_STOCK
}

enum AdminUserStatus {
  ACTIVE
  INACTIVE
}

enum OrderStatus {
  NEW
  CONFIRMED
  PREPARING
  DELIVERING
  COMPLETED
  CANCELLED
}

enum PaymentStatus {
  PENDING
  PAID
}

enum NotificationType {
  NEW_ORDER
  PAYMENT_CONFIRMED
}

model AdminUser {
  id           String          @id @default(uuid()) @db.Uuid
  loginName    String          @unique @map("login_name") @db.VarChar(255)
  passwordHash String          @map("password_hash") @db.VarChar(255)
  status       AdminUserStatus @default(ACTIVE)
  lastLoginAt  DateTime?       @map("last_login_at")
  createdAt    DateTime        @default(now()) @map("created_at")
  updatedAt    DateTime        @updatedAt @map("updated_at")

  sessions          AdminSession[]
  confirmedPayments OrderPayment[]       @relation("PaymentConfirmedBy")
  statusChanges     OrderStatusHistory[]
  createdQrConfigs  PaymentQrConfig[]

  @@map("admin_users")
}

model AdminSession {
  id          String    @id @default(uuid()) @db.Uuid
  adminUserId String    @map("admin_user_id") @db.Uuid
  tokenHash   String    @unique @map("token_hash") @db.VarChar(255)
  expiresAt   DateTime  @map("expires_at")
  revokedAt   DateTime? @map("revoked_at")
  createdAt   DateTime  @default(now()) @map("created_at")

  adminUser AdminUser @relation(fields: [adminUserId], references: [id])

  @@map("admin_sessions")
}

model Product {
  id                 String             @id @default(uuid()) @db.Uuid
  name               String             @db.VarChar(200)
  slug               String             @unique @db.VarChar(220)
  description        String?            @db.Text
  availabilityStatus AvailabilityStatus @default(AVAILABLE) @map("availability_status")
  createdAt          DateTime           @default(now()) @map("created_at")
  updatedAt          DateTime           @updatedAt @map("updated_at")

  images      ProductImage[]
  variants    ProductVariant[]
  packages    ProductPackage[]
  sellOptions ProductSellOption[]
  orderItems  OrderItem[]

  @@map("products")
}

model ProductVariant {
  id                 String             @id @default(uuid()) @db.Uuid
  productId          String             @map("product_id") @db.Uuid
  name               String             @db.VarChar(120)
  availabilityStatus AvailabilityStatus @default(AVAILABLE) @map("availability_status")
  displayOrder       Int                @default(0) @map("display_order")

  product     Product             @relation(fields: [productId], references: [id], onDelete: Cascade)
  sellOptions ProductSellOption[]

  @@map("product_variants")
}

model ProductPackage {
  id           String @id @default(uuid()) @db.Uuid
  productId    String @map("product_id") @db.Uuid
  label        String @db.VarChar(80)
  displayOrder Int    @default(0) @map("display_order")

  product     Product             @relation(fields: [productId], references: [id], onDelete: Cascade)
  sellOptions ProductSellOption[]

  @@map("product_packages")
}

model ProductSellOption {
  id                 String             @id @default(uuid()) @db.Uuid
  productId          String             @map("product_id") @db.Uuid
  variantId          String?            @map("variant_id") @db.Uuid
  packageId          String?            @map("package_id") @db.Uuid
  price              Decimal            @db.Decimal(12, 0)
  availabilityStatus AvailabilityStatus @default(AVAILABLE) @map("availability_status")
  updatedAt          DateTime           @updatedAt @map("updated_at")

  product    Product         @relation(fields: [productId], references: [id], onDelete: Cascade)
  variant    ProductVariant? @relation(fields: [variantId], references: [id])
  package    ProductPackage? @relation(fields: [packageId], references: [id])
  orderItems OrderItem[]

  @@unique([productId, variantId, packageId], name: "uniq_sell_option_combo")
  @@index([productId, availabilityStatus])
  @@map("product_sell_options")
}

model ProductImage {
  id         String   @id @default(uuid()) @db.Uuid
  productId  String   @map("product_id") @db.Uuid
  objectKey  String   @map("object_key") @db.VarChar(500)
  publicUrl  String   @map("public_url") @db.Text
  sortOrder  Int      @default(0) @map("sort_order")
  isPrimary  Boolean  @default(false) @map("is_primary")
  createdAt  DateTime @default(now()) @map("created_at")

  product Product @relation(fields: [productId], references: [id], onDelete: Cascade)

  @@map("product_images")
}

model Order {
  id                    String      @id @default(uuid()) @db.Uuid
  orderCode             String      @unique @map("order_code") @db.VarChar(40)
  publicAccessTokenHash String      @map("public_access_token_hash") @db.VarChar(255)
  customerName          String      @map("customer_name") @db.VarChar(100)
  phone                 String      @db.VarChar(20)
  deliveryAddress       String      @map("delivery_address") @db.VarChar(500)
  note                  String?     @db.VarChar(1000)
  subtotal              Decimal     @db.Decimal(12, 0)
  orderStatus           OrderStatus @default(NEW) @map("order_status")
  idempotencyKey        String      @unique @map("idempotency_key") @db.VarChar(100)
  createdAt             DateTime    @default(now()) @map("created_at")
  updatedAt             DateTime    @updatedAt @map("updated_at")

  items         OrderItem[]
  payment       OrderPayment?
  statusHistory OrderStatusHistory[]
  notifications AdminNotification[]

  @@index([createdAt(sort: Desc)])
  @@index([orderStatus, createdAt(sort: Desc)])
  @@map("orders")
}

model OrderItem {
  id                  String  @id @default(uuid()) @db.Uuid
  orderId             String  @map("order_id") @db.Uuid
  productId           String? @map("product_id") @db.Uuid
  sellOptionId        String? @map("sell_option_id") @db.Uuid
  productNameSnapshot String  @map("product_name_snapshot") @db.VarChar(200)
  variantSnapshot     String? @map("variant_snapshot") @db.VarChar(120)
  packageSnapshot     String? @map("package_snapshot") @db.VarChar(80)
  unitPrice           Decimal @map("unit_price") @db.Decimal(12, 0)
  quantity            Int
  lineTotal           Decimal @map("line_total") @db.Decimal(12, 0)

  order      Order              @relation(fields: [orderId], references: [id], onDelete: Cascade)
  product    Product?           @relation(fields: [productId], references: [id])
  sellOption ProductSellOption? @relation(fields: [sellOptionId], references: [id])

  @@map("order_items")
}

model OrderPayment {
  id                 String        @id @default(uuid()) @db.Uuid
  orderId            String        @unique @map("order_id") @db.Uuid
  qrConfigId         String?       @map("qr_config_id") @db.Uuid
  amount             Decimal       @db.Decimal(12, 0)
  status             PaymentStatus @default(PENDING)
  confirmedByAdminId String?       @map("confirmed_by_admin_id") @db.Uuid
  confirmedAt        DateTime?     @map("confirmed_at")
  createdAt          DateTime      @default(now()) @map("created_at")
  updatedAt          DateTime      @updatedAt @map("updated_at")

  order            Order            @relation(fields: [orderId], references: [id], onDelete: Cascade)
  qrConfig         PaymentQrConfig? @relation(fields: [qrConfigId], references: [id])
  confirmedByAdmin AdminUser?       @relation("PaymentConfirmedBy", fields: [confirmedByAdminId], references: [id])

  @@index([status, updatedAt])
  @@map("order_payments")
}

model OrderStatusHistory {
  id               String       @id @default(uuid()) @db.Uuid
  orderId          String       @map("order_id") @db.Uuid
  fromStatus       OrderStatus? @map("from_status")
  toStatus         OrderStatus  @map("to_status")
  changedByAdminId String?      @map("changed_by_admin_id") @db.Uuid
  reason           String?      @db.VarChar(500)
  createdAt        DateTime     @default(now()) @map("created_at")

  order          Order      @relation(fields: [orderId], references: [id], onDelete: Cascade)
  changedByAdmin AdminUser? @relation(fields: [changedByAdminId], references: [id])

  @@map("order_status_history")
}

model PaymentQrConfig {
  id               String   @id @default(uuid()) @db.Uuid
  objectKey        String   @map("object_key") @db.VarChar(500)
  imageUrl         String   @map("image_url") @db.Text
  isActive         Boolean  @default(false) @map("is_active")
  createdByAdminId String   @map("created_by_admin_id") @db.Uuid
  activatedAt      DateTime @map("activated_at")
  createdAt        DateTime @default(now()) @map("created_at")

  createdByAdmin AdminUser      @relation(fields: [createdByAdminId], references: [id])
  payments       OrderPayment[]

  @@map("payment_qr_configs")
}

model AdminNotification {
  id             String           @id @default(uuid()) @db.Uuid
  type           NotificationType
  relatedOrderId String?          @map("related_order_id") @db.Uuid
  title          String           @db.VarChar(200)
  content        String           @db.VarChar(1000)
  isRead         Boolean          @default(false) @map("is_read")
  createdAt      DateTime         @default(now()) @map("created_at")
  readAt         DateTime?        @map("read_at")

  relatedOrder Order? @relation(fields: [relatedOrderId], references: [id])

  @@index([isRead, createdAt(sort: Desc)])
  @@map("admin_notifications")
}

model StorefrontSettings {
  id                   Int      @id @default(1)
  facebookUrl          String?  @map("facebook_url") @db.Text
  zaloUrl              String?  @map("zalo_url") @db.Text
  phone                String?  @db.VarChar(20)
  storeLocation        String   @map("store_location") @db.VarChar(255)
  freeDeliveryRadiusKm Decimal  @default(5) @map("free_delivery_radius_km") @db.Decimal(5, 2)
  updatedAt            DateTime @updatedAt @map("updated_at")

  @@map("storefront_settings")
}
```

⚠️ **Caveat cần xử lý bằng raw SQL migration** (`prisma migrate dev --create-only` rồi sửa file migration):
- `product_sell_options`: unique `(product_id, variant_id, package_id)` — Postgres coi NULL là distinct nên 2 hàng cùng `variant_id = NULL` vẫn pass. Enforce thêm ở `CatalogService` trước khi insert, hoặc thêm expression unique index dùng `COALESCE`.
- `payment_qr_configs`: chỉ 1 row `is_active = true` — thêm partial unique index:
  ```sql
  CREATE UNIQUE INDEX uniq_active_qr_config ON payment_qr_configs (is_active) WHERE is_active = true;
  ```

## 4. PrismaModule / PrismaService

```ts
// apps/api/src/prisma/prisma.service.ts
import { Injectable, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  async onModuleInit() {
    await this.$connect();
  }
  async onModuleDestroy() {
    await this.$disconnect();
  }
}
```

```ts
// apps/api/src/prisma/prisma.module.ts
import { Global, Module } from "@nestjs/common";
import { PrismaService } from "./prisma.service";

@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}
```

`@Global()` để mọi module inject `PrismaService` mà không cần khai lại trong `imports` — chỉ import 1 lần ở `AppModule`.

## 5. Validation — ZodValidationPipe (thay `class-validator` mặc định của Nest)

```ts
// apps/api/src/common/pipes/zod-validation.pipe.ts
import { ArgumentMetadata, Injectable, PipeTransform } from "@nestjs/common";
import type { ZodSchema } from "zod";
import { Errors } from "../errors";

@Injectable()
export class ZodValidationPipe implements PipeTransform {
  constructor(private readonly schema: ZodSchema) {}

  transform(value: unknown, _metadata: ArgumentMetadata) {
    const result = this.schema.safeParse(value);
    if (!result.success) {
      throw Errors.validation(result.error.flatten());
    }
    return result.data;
  }
}
```

Dùng trực tiếp trên tham số, không cần global pipe (mỗi route validate schema khác nhau):

```ts
@Post()
create(@Body(new ZodValidationPipe(createOrderSchema)) body: CreateOrderInput) {
  return this.orderService.createOrder(body);
}
```

Schema import từ `packages/shared-types` — **cùng schema FE dùng cho `react-hook-form`/`zodResolver`** (chi tiết `02-FE-FOUNDATION.md` §6).

## 6. Error handling — AppError + Global Exception Filter

```ts
// apps/api/src/common/errors.ts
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
```

| Code | HTTP | Ý nghĩa | Nguồn FR |
|---|---|---|---|
| `AUTH_001` | 401 | Sai login name/password | FR02 |
| `AUTH_002` | 401 | Session hết hạn/không hợp lệ | FR02 |
| `VAL_001` | 422 | Thiếu trường bắt buộc / Zod fail | FR08 |
| `CART_001` | 409 | Giỏ hàng rỗng khi checkout | FR07, FR08 |
| `PRODUCT_001` | 404 | Sản phẩm không tồn tại | FR04, FR15, FR18 |
| `PRODUCT_002` | 409 | Sell option OUT_OF_STOCK | FR05, FR06 |
| `PRODUCT_003` | 422 | Tổ hợp variant/package không hợp lệ | FR05, FR16 |
| `PAYMENT_001` | 409 | Chưa có QR active | FR09 |
| `PAYMENT_002` | 409 | Payment đã PAID (double confirm) | FR11 |
| `PAYMENT_003` | 409 | Payment không PENDING | FR11 |
| `ORDER_001` | 404 | Order không tồn tại | FR13, FR14 |
| `ORDER_002` | 409 | Item hết hàng khi create order | FR12 |
| `ORDER_003` | 422 | Transition không hợp lệ | FR13 |
| `ORDER_004` | 409 | Idempotency key đã xử lý | FR12 |
| `MEDIA_001` | 502 | Upload/lưu object storage thất bại | FR10, FR17 |
| `SYS_002` | 200/404 | Không có dữ liệu (catalog rỗng, kênh liên hệ chưa cấu hình) | FR03, FR19 |

```ts
// apps/api/src/common/filters/app-exception.filter.ts
import { ArgumentsHost, Catch, ExceptionFilter, HttpException, Logger } from "@nestjs/common";
import type { Response } from "express";
import { AppError } from "../errors";

@Catch()
export class AppExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(AppExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();

    if (exception instanceof AppError) {
      return res
        .status(exception.httpStatus)
        .json({ error: { code: exception.code, message: exception.message, details: exception.details } });
    }
    if (exception instanceof HttpException) {
      return res.status(exception.getStatus()).json({ error: { code: "SYS_001", message: exception.message } });
    }
    this.logger.error(exception); // TODO: thay bằng pino/nest-winston structured logger
    return res.status(500).json({ error: { code: "SYS_001", message: "Internal server error" } });
  }
}
```

Đăng ký global trong `main.ts` (`app.useGlobalFilters(new AppExceptionFilter())`) — không cần đăng ký lại ở từng module.

## 7. Auth — session tự quản lý qua `admin_sessions`

Không dùng `express-session` + store adapter vì schema `admin_sessions` (SRS §10.1) đã tự thiết kế cột `token_hash/expires_at/revoked_at` riêng — viết `AuthService` + `SessionAuthGuard` thao tác trực tiếp Prisma, tránh 2 tầng session (Nest session store lẫn bảng nghiệp vụ) chồng chéo.

```ts
// apps/api/src/modules/auth/auth.service.ts
import { Injectable } from "@nestjs/common";
import * as crypto from "node:crypto";
import * as argon2 from "argon2";
import { PrismaService } from "../../prisma/prisma.service";
import { Errors } from "../../common/errors";

const SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8h

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService) {}

  async login(loginName: string, password: string) {
    const admin = await this.prisma.adminUser.findUnique({ where: { loginName } });
    if (!admin || admin.status !== "ACTIVE") throw Errors.invalidCredentials();

    const valid = await argon2.verify(admin.passwordHash, password);
    if (!valid) throw Errors.invalidCredentials();

    const token = crypto.randomBytes(32).toString("hex");
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

    await this.prisma.$transaction([
      this.prisma.adminSession.create({ data: { adminUserId: admin.id, tokenHash, expiresAt } }),
      this.prisma.adminUser.update({ where: { id: admin.id }, data: { lastLoginAt: new Date() } }),
    ]);

    return { token, expiresAt, admin };
  }

  async validateSession(token: string) {
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    const session = await this.prisma.adminSession.findUnique({
      where: { tokenHash },
      include: { adminUser: true },
    });
    if (!session || session.revokedAt || session.expiresAt < new Date()) {
      throw Errors.sessionExpired();
    }
    return session.adminUser;
  }

  async logout(token: string) {
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    await this.prisma.adminSession.updateMany({
      where: { tokenHash },
      data: { revokedAt: new Date() },
    });
  }
}
```

```ts
// apps/api/src/common/guards/session-auth.guard.ts
import { CanActivate, ExecutionContext, Injectable } from "@nestjs/common";
import { AuthService } from "../../modules/auth/auth.service";
import { Errors } from "../errors";

export const SESSION_COOKIE_NAME = "eat_clean_admin_session";

@Injectable()
export class SessionAuthGuard implements CanActivate {
  constructor(private readonly authService: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest();
    const token = req.cookies?.[SESSION_COOKIE_NAME];
    if (!token) throw Errors.sessionExpired();
    req.adminUser = await this.authService.validateSession(token);
    return true;
  }
}
```

```ts
// apps/api/src/common/decorators/current-admin.decorator.ts
import { createParamDecorator, ExecutionContext } from "@nestjs/common";

export const CurrentAdmin = createParamDecorator((_: unknown, ctx: ExecutionContext) => {
  const req = ctx.switchToHttp().getRequest();
  return req.adminUser;
});
```

```ts
// apps/api/src/modules/auth/auth.controller.ts
import { Body, Controller, Post, Res } from "@nestjs/common";
import type { Response } from "express";
import { AuthService } from "./auth.service";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { adminLoginSchema, type AdminLoginInput } from "@eat-clean/shared-types";
import { SESSION_COOKIE_NAME } from "../../common/guards/session-auth.guard";

@Controller("admin/auth")
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post("login")
  async login(
    @Body(new ZodValidationPipe(adminLoginSchema)) body: AdminLoginInput,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { token, expiresAt, admin } = await this.authService.login(body.loginName, body.password);
    res.cookie(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      domain: process.env.COOKIE_DOMAIN,
      expires: expiresAt,
    });
    return { admin: { id: admin.id, loginName: admin.loginName } };
  }
}
```

Áp guard cho toàn bộ Admin controller ở class-level (không phải global — vì có cả controller public):

```ts
@UseGuards(SessionAuthGuard)
@Controller("admin/orders")
export class OrderAdminController { /* ... */ }
```

## 8. Order creation service — server-authoritative pricing (FR12, SRS §11.1)

FE chỉ gửi `sell_option_id + quantity`, BE tự resolve giá/availability, không tin số từ client (SRS §13, §12 SEC).

```ts
// apps/api/src/modules/order/order.service.ts
import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { Errors } from "../../common/errors";
import { generateOrderCode, generatePublicAccessToken, hashToken } from "./order.utils";
import type { CreateOrderInput } from "@eat-clean/shared-types";

@Injectable()
export class OrderService {
  constructor(private readonly prisma: PrismaService) {}

  async createOrder(input: CreateOrderInput) {
    // 1. Idempotency check trước khi mở transaction nặng
    const existing = await this.prisma.order.findUnique({ where: { idempotencyKey: input.idempotencyKey } });
    if (existing) throw Errors.duplicateIdempotencyKey();

    return this.prisma.$transaction(async (tx) => {
      // 2. Đọc lại toàn bộ sell option hiện hành — KHÔNG dùng price/name do FE gửi
      const sellOptionIds = input.items.map((i) => i.sellOptionId);
      const sellOptions = await tx.productSellOption.findMany({
        where: { id: { in: sellOptionIds } },
        include: { product: true, variant: true, package: true },
      });
      const bySellOptionId = new Map(sellOptions.map((so) => [so.id, so]));

      // 3. Validate từng item: tồn tại + AVAILABLE. Item nào fail → toàn bộ fail (AC_ORDER_001_02)
      for (const item of input.items) {
        const so = bySellOptionId.get(item.sellOptionId);
        if (!so) throw Errors.productNotFound();
        if (so.availabilityStatus === "OUT_OF_STOCK") throw Errors.orderItemUnavailable(item.sellOptionId);
      }

      // 4. Tính subtotal server-side, snapshot dữ liệu tại thời điểm tạo đơn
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

      // 5. Public access token: trả plaintext cho FE 1 lần, chỉ lưu hash trong DB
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
        include: { items: true, payment: true },
      });

      return { order, publicAccessToken, qrConfig: activeQr };
    });
  }
}
```

```ts
// apps/api/src/modules/order/order.controller.ts (public)
import { Body, Controller, Post } from "@nestjs/common";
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
}
```

⚠️ Lưu ý implement bổ sung:
- `generateOrderCode` phải retry-safe nếu đụng unique constraint (dùng sequence/format `EC-{yyyyMMdd}-{seq}` query trong transaction).
- `POST /api/v1/public/orders` cần rate limiter riêng (chống spam) — mục 10.
- Không dùng optimistic UI ở FE cho bước này (SRS §13).

## 9. Order status transition (FR13, SRS §6.1)

```ts
// apps/api/src/modules/order/order.state-machine.ts
import type { OrderStatus } from "@prisma/client";
import { Errors } from "../../common/errors";

/** Draft theo OPEN-03 — cần BA xác nhận trước production */
const ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  NEW: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["PREPARING", "CANCELLED"],
  PREPARING: ["DELIVERING", "CANCELLED"],
  DELIVERING: ["COMPLETED", "CANCELLED"],
  COMPLETED: [],
  CANCELLED: [],
};

export function assertValidTransition(from: OrderStatus, to: OrderStatus): void {
  if (!ALLOWED_TRANSITIONS[from].includes(to)) {
    throw Errors.invalidStatusTransition(from, to);
  }
}
```

`OrderService.updateStatus(orderId, to, adminId, reason)` đọc `order.orderStatus` trong transaction → `assertValidTransition` → update `order.orderStatus` + insert `OrderStatusHistory` cùng transaction (AC_ORDER_002_05). `to === "CANCELLED"` nên bắt `reason` bắt buộc ở Zod schema tương ứng.

```ts
// apps/api/src/modules/order/order-admin.controller.ts
import { Body, Controller, Get, Param, Patch, Query, UseGuards } from "@nestjs/common";
import type { AdminUser } from "@prisma/client";
import { OrderService } from "./order.service";
import { SessionAuthGuard } from "../../common/guards/session-auth.guard";
import { CurrentAdmin } from "../../common/decorators/current-admin.decorator";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { updateOrderStatusSchema, orderFilterSchema } from "@eat-clean/shared-types";
import type { UpdateOrderStatusInput, OrderFilterInput } from "@eat-clean/shared-types";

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
```

## 10. Bootstrap (`main.ts`) & bảo mật tầng ứng dụng

```ts
// apps/api/src/main.ts
import { NestFactory } from "@nestjs/core";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { AppModule } from "./app.module";
import { AppExceptionFilter } from "./common/filters/app-exception.filter";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.use(helmet());
  app.enableCors({ origin: process.env.WEB_ORIGIN, credentials: true });
  app.use(cookieParser());
  app.useGlobalFilters(new AppExceptionFilter());
  app.setGlobalPrefix("api/v1");

  await app.listen(process.env.PORT ?? 4000);
}
bootstrap();
```

| Cơ chế | Mục đích | SRS ref | Ghi chú Nest |
|---|---|---|---|
| `helmet()` | Security headers mặc định | §12 SEC | Áp dụng ngay trong `main.ts` |
| Cookie HttpOnly + Secure (mục 7) | Admin auth — không JWT/localStorage | §12 SEC | Tự set qua `res.cookie()`, không dùng `express-session` |
| CSRF token | Mọi Admin mutation vì dùng cookie-based auth | §12 SEC | Thêm `csurf` middleware hoặc double-submit-cookie tự viết, áp `@UseGuards` riêng cho method POST/PUT/PATCH/DELETE ở các `*AdminController` |
| `ZodValidationPipe(schema)` | Validate body/query theo schema `packages/shared-types` | §13 | Khai theo từng route (mục 5) |
| `SessionAuthGuard` | Guard mọi route `/api/v1/admin/*` | FR02 | `@UseGuards()` ở class-level từng Admin controller |
| Rate limiter (`@nestjs/throttler`) | Chống spam `POST /public/orders`, brute-force `POST /admin/auth/login` | §12 REL | `ThrottlerModule.forRoot()` ở `AppModule`, override riêng per-route bằng `@Throttle()` |

`GET /health` (không auth, không đụng DB nặng) khai riêng ở `HealthController` — dùng cho Docker healthcheck (chi tiết `03-DEVOPS-DEPLOY-VPS.md`).

## 11. Environment variables (`.env.example`)

```bash
NODE_ENV=production
PORT=4000
DATABASE_URL=postgresql://eatclean:CHANGE_ME@postgres:5432/eatclean?schema=public
SESSION_SECRET=CHANGE_ME_LONG_RANDOM_STRING
COOKIE_DOMAIN=.eatclean.example.com
WEB_ORIGIN=https://eatclean.example.com

# Object storage (S3-compatible — MinIO tự host hoặc Cloudflare R2)
S3_ENDPOINT=https://s3.eatclean.example.com
S3_REGION=auto
S3_BUCKET=eat-clean-media
S3_ACCESS_KEY_ID=CHANGE_ME
S3_SECRET_ACCESS_KEY=CHANGE_ME
S3_PUBLIC_BASE_URL=https://media.eatclean.example.com

MEDIA_MAX_UPLOAD_MB=5
MEDIA_ALLOWED_MIME=image/jpeg,image/png,image/webp
```

## 12. Testing (Jest — mặc định Nest CLI)

Nest CLI scaffold sẵn Jest (`unit` + `test/jest-e2e.json`); giữ Jest cho BE thay vì Vitest để tận dụng `@nestjs/testing` (`Test.createTestingModule`) vốn build cho Jest.

- Unit: `order.state-machine.spec.ts` (mọi transition hợp lệ/không hợp lệ), `order.service.spec.ts` (mock `PrismaService`, verify server-side pricing không bị ảnh hưởng bởi giá trị FE gửi).
- E2e (`test/*.e2e-spec.ts`, dùng `supertest` có sẵn trong Nest): cover minimum regression set SRS §15 chạy với Postgres test container — guest purchase không login gate, option hết hàng không add-cart-được, double submit checkout không tạo đơn trùng, double-confirm payment bị chặn, v.v.

## 13. package.json scripts

```json
{
  "scripts": {
    "build": "nest build",
    "start": "node dist/main.js",
    "start:dev": "nest start --watch",
    "prisma:generate": "prisma generate",
    "prisma:migrate:dev": "prisma migrate dev",
    "prisma:migrate:deploy": "prisma migrate deploy",
    "lint": "eslint \"{src,test}/**/*.ts\"",
    "typecheck": "tsc --noEmit -p tsconfig.json",
    "test": "jest",
    "test:e2e": "jest --config ./test/jest-e2e.json"
  }
}
```
