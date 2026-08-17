import { z } from "zod";

export const storefrontConfigSchema = z.object({
  facebookUrl: z.string().url().nullable(),
  zaloUrl: z.string().url().nullable(),
  phone: z.string().nullable(),
  storeLocation: z.string(),
  freeDeliveryRadiusKm: z.number(),
});
export type StorefrontConfig = z.infer<typeof storefrontConfigSchema>;
