import Link from "next/link";
import { Tag } from "../ui/Badge";
import type { ProductListItem } from "@eat-clean/shared-types";

export function ProductCard({ product }: { product: ProductListItem }) {
  return (
    <Link
      href={`/products/${product.slug}`}
      className="flex flex-col overflow-hidden rounded-card border border-line bg-white transition-shadow hover:shadow-card"
    >
      <div className="relative h-40 bg-surface-muted">
        {product.primaryImageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={product.primaryImageUrl} alt={product.name} className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-ink-faint">Chưa có ảnh</div>
        )}
        {product.availabilityStatus === "OUT_OF_STOCK" && (
          <Tag tone="dark" className="absolute left-3 top-3">
            Hết hàng
          </Tag>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="text-[15px] font-semibold leading-snug">{product.name}</div>
        <div className="mt-auto flex items-center justify-between pt-1">
          <div className="text-lg font-bold text-brand-800">
            {product.fromPrice ? `${product.fromPrice.toLocaleString("vi-VN")}đ` : "Liên hệ"}
          </div>
          <div className="flex h-[34px] w-[34px] items-center justify-center rounded-[9px] bg-brand-100 text-xl font-semibold text-brand-600">
            +
          </div>
        </div>
      </div>
    </Link>
  );
}
