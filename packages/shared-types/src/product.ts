import { z } from "zod";
import { availabilityStatusEnum } from "./enums";

export const productImageSchema = z.object({
  id: z.string().uuid(),
  publicUrl: z.string().url(),
  isPrimary: z.boolean(),
  sortOrder: z.number().int(),
});

export const sellOptionSchema = z.object({
  id: z.string().uuid(),
  variantId: z.string().uuid().nullable(),
  variantName: z.string().nullable(),
  packageId: z.string().uuid().nullable(),
  packageLabel: z.string().nullable(),
  price: z.number(),
  availabilityStatus: availabilityStatusEnum,
});

export const productListItemSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  slug: z.string(),
  primaryImageUrl: z.string().url().nullable(),
  fromPrice: z.number().nullable(),
  availabilityStatus: availabilityStatusEnum,
});
export type ProductListItem = z.infer<typeof productListItemSchema>;

export const productDetailSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  slug: z.string(),
  description: z.string().nullable(),
  availabilityStatus: availabilityStatusEnum,
  images: z.array(productImageSchema),
  variants: z.array(
    z.object({ id: z.string().uuid(), name: z.string(), availabilityStatus: availabilityStatusEnum }),
  ),
  packages: z.array(z.object({ id: z.string().uuid(), label: z.string() })),
  sellOptions: z.array(sellOptionSchema),
});
export type ProductDetail = z.infer<typeof productDetailSchema>;

export const createProductSchema = z.object({
  name: z.string().min(1).max(200),
  description: z.string().max(5000).optional(),
});
export type CreateProductInput = z.infer<typeof createProductSchema>;

export const updateProductSchema = createProductSchema.partial();
export type UpdateProductInput = z.infer<typeof updateProductSchema>;

export const updateAvailabilitySchema = z.object({
  scope: z.enum(["PRODUCT", "SELL_OPTION"]),
  targetId: z.string().uuid(),
  availabilityStatus: availabilityStatusEnum,
});
export type UpdateAvailabilityInput = z.infer<typeof updateAvailabilitySchema>;

// `tempId` là khóa tương quan phía client (client-generated), KHÔNG phải id thật trong DB.
// Lý do cần tempId: khi tạo mới 1 biến thể + 1 sell-option cùng lúc, client chưa biết id thật
// (server sinh UUID lúc insert) nên không thể set `sellOptions[].variantId` = id biến thể mới.
// Với dòng đã tồn tại, client set `tempId` = chính `id` thật để BE vẫn resolve đúng.
export const upsertSellOptionsSchema = z.object({
  variants: z.array(
    z.object({
      tempId: z.string().min(1),
      id: z.string().uuid().optional(),
      name: z.string().min(1),
      displayOrder: z.number().int().default(0),
    }),
  ),
  packages: z.array(
    z.object({
      tempId: z.string().min(1),
      id: z.string().uuid().optional(),
      label: z.string().min(1),
      displayOrder: z.number().int().default(0),
    }),
  ),
  sellOptions: z.array(
    z.object({
      id: z.string().uuid().optional(),
      variantTempId: z.string().nullable(),
      packageTempId: z.string().nullable(),
      price: z.number().nonnegative(),
    }),
  ),
});
export type UpsertSellOptionsInput = z.infer<typeof upsertSellOptionsSchema>;
