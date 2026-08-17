import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { Errors } from "../../common/errors";
import type {
  CreateProductInput,
  UpdateProductInput,
  UpsertSellOptionsInput,
  UpdateAvailabilityInput,
} from "@eat-clean/shared-types";
import { slugify } from "./catalog.utils";

@Injectable()
export class CatalogService {
  constructor(private readonly prisma: PrismaService) {}

  async listPublicProducts() {
    const products = await this.prisma.product.findMany({
      include: {
        images: { where: { isPrimary: true }, take: 1 },
        sellOptions: { where: { availabilityStatus: "AVAILABLE" }, orderBy: { price: "asc" }, take: 1 },
      },
      orderBy: { createdAt: "desc" },
    });

    return products.map((p) => ({
      id: p.id,
      name: p.name,
      slug: p.slug,
      primaryImageUrl: p.images[0]?.publicUrl ?? null,
      fromPrice: p.sellOptions[0]?.price.toNumber() ?? null,
      availabilityStatus: p.availabilityStatus,
    }));
  }

  async getPublicProductBySlug(slug: string) {
    const product = await this.prisma.product.findUnique({
      where: { slug },
      include: {
        images: { orderBy: { sortOrder: "asc" } },
        variants: { orderBy: { displayOrder: "asc" } },
        packages: { orderBy: { displayOrder: "asc" } },
        sellOptions: true,
      },
    });
    if (!product) throw Errors.productNotFound();

    return {
      id: product.id,
      name: product.name,
      slug: product.slug,
      description: product.description,
      availabilityStatus: product.availabilityStatus,
      images: product.images.map((i) => ({
        id: i.id,
        publicUrl: i.publicUrl,
        isPrimary: i.isPrimary,
        sortOrder: i.sortOrder,
      })),
      variants: product.variants.map((v) => ({ id: v.id, name: v.name, availabilityStatus: v.availabilityStatus })),
      packages: product.packages.map((pkg) => ({ id: pkg.id, label: pkg.label })),
      sellOptions: product.sellOptions.map((so) => ({
        id: so.id,
        variantId: so.variantId,
        variantName: product.variants.find((v) => v.id === so.variantId)?.name ?? null,
        packageId: so.packageId,
        packageLabel: product.packages.find((pk) => pk.id === so.packageId)?.label ?? null,
        price: so.price.toNumber(),
        availabilityStatus: so.availabilityStatus,
      })),
    };
  }

  async getAdminProductDetail(productId: string) {
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
      include: { images: true, variants: true, packages: true, sellOptions: true },
    });
    if (!product) throw Errors.productNotFound();
    return product;
  }

  async createProduct(input: CreateProductInput) {
    const slug = await this.generateUniqueSlug(input.name);
    return this.prisma.product.create({
      data: { name: input.name, description: input.description, slug },
    });
  }

  async updateProduct(productId: string, input: UpdateProductInput) {
    const product = await this.prisma.product.findUnique({ where: { id: productId } });
    if (!product) throw Errors.productNotFound();
    return this.prisma.product.update({ where: { id: productId }, data: input });
  }

  /**
   * FR16 — dùng `tempId` (khóa tương quan phía client) để resolve variant/package mới tạo
   * sang id thật trong CÙNG 1 transaction trước khi ghi sellOptions (xem shared-types/product.ts).
   */
  async upsertSellOptions(productId: string, input: UpsertSellOptionsInput) {
    const product = await this.prisma.product.findUnique({ where: { id: productId } });
    if (!product) throw Errors.productNotFound();

    return this.prisma.$transaction(async (tx) => {
      const variantIdByTemp = new Map<string, string>();
      for (const variant of input.variants) {
        if (variant.id) {
          await tx.productVariant.update({
            where: { id: variant.id },
            data: { name: variant.name, displayOrder: variant.displayOrder },
          });
          variantIdByTemp.set(variant.tempId, variant.id);
        } else {
          const created = await tx.productVariant.create({
            data: { productId, name: variant.name, displayOrder: variant.displayOrder },
          });
          variantIdByTemp.set(variant.tempId, created.id);
        }
      }

      const packageIdByTemp = new Map<string, string>();
      for (const pkg of input.packages) {
        if (pkg.id) {
          await tx.productPackage.update({
            where: { id: pkg.id },
            data: { label: pkg.label, displayOrder: pkg.displayOrder },
          });
          packageIdByTemp.set(pkg.tempId, pkg.id);
        } else {
          const created = await tx.productPackage.create({
            data: { productId, label: pkg.label, displayOrder: pkg.displayOrder },
          });
          packageIdByTemp.set(pkg.tempId, created.id);
        }
      }

      // Chặn trùng tổ hợp variant/package ở service layer — bổ sung cho unique index DB
      // (Postgres coi NULL là distinct nên unique index không tự chặn hết mọi trường hợp).
      const comboKeys = new Set<string>();
      for (const so of input.sellOptions) {
        const variantId = so.variantTempId ? (variantIdByTemp.get(so.variantTempId) ?? null) : null;
        const packageId = so.packageTempId ? (packageIdByTemp.get(so.packageTempId) ?? null) : null;
        const key = `${variantId ?? "null"}::${packageId ?? "null"}`;
        if (comboKeys.has(key)) throw Errors.invalidOptionCombo();
        comboKeys.add(key);

        if (so.id) {
          await tx.productSellOption.update({ where: { id: so.id }, data: { variantId, packageId, price: so.price } });
        } else {
          await tx.productSellOption.create({ data: { productId, variantId, packageId, price: so.price } });
        }
      }

      return tx.product.findUnique({
        where: { id: productId },
        include: { images: true, variants: true, packages: true, sellOptions: true },
      });
    });
  }

  async updateAvailability(productId: string, input: UpdateAvailabilityInput) {
    if (input.scope === "PRODUCT") {
      const product = await this.prisma.product.findUnique({ where: { id: productId } });
      if (!product) throw Errors.productNotFound();
      return this.prisma.product.update({
        where: { id: productId },
        data: { availabilityStatus: input.availabilityStatus },
      });
    }
    const sellOption = await this.prisma.productSellOption.findUnique({ where: { id: input.targetId } });
    if (!sellOption || sellOption.productId !== productId) throw Errors.productNotFound();
    return this.prisma.productSellOption.update({
      where: { id: input.targetId },
      data: { availabilityStatus: input.availabilityStatus },
    });
  }

  private async generateUniqueSlug(name: string): Promise<string> {
    const base = slugify(name);
    let slug = base;
    let suffix = 1;
    // eslint-disable-next-line no-await-in-loop
    while (await this.prisma.product.findUnique({ where: { slug } })) {
      slug = `${base}-${suffix++}`;
    }
    return slug;
  }
}
