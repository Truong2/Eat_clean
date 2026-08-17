"use client";

import { useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { useRouter } from "next/navigation";
import { Skeleton } from "antd";
import { useProductDetail } from "../../../../hooks/useProducts";
import { useCart } from "../../../../hooks/useCart";
import { Chip } from "../../../../components/ui/Chip";
import { Button } from "../../../../components/ui/Button";
import { QuantityStepper } from "../../../../components/ui/QuantityStepper";
import { Tag } from "../../../../components/ui/Badge";
import { EmptyState } from "../../../../components/ui/EmptyState";

export default function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const { data: product, isLoading } = useProductDetail(slug);
  const { addItem } = useCart();

  const [activeImage, setActiveImage] = useState(0);
  const [variantId, setVariantId] = useState<string | null>(null);
  const [packageId, setPackageId] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);

  const selectedSellOption = useMemo(() => {
    if (!product) return null;
    return product.sellOptions.find((so) => so.variantId === variantId && so.packageId === packageId) ?? null;
  }, [product, variantId, packageId]);

  if (isLoading) return <Skeleton active paragraph={{ rows: 8 }} />;
  if (!product) {
    return (
      <EmptyState
        title="Không tìm thấy sản phẩm"
        description="Sản phẩm có thể đã bị gỡ khỏi thực đơn."
        action={
          <Button variant="outline-brand" onClick={() => router.push("/")}>
            Về trang chủ
          </Button>
        }
      />
    );
  }

  const canAddToCart =
    !!selectedSellOption && selectedSellOption.availabilityStatus === "AVAILABLE" && product.availabilityStatus === "AVAILABLE";
  const subtotal = selectedSellOption ? selectedSellOption.price * quantity : 0;

  return (
    <div>
      <div className="mb-5 text-sm text-ink-muted">
        Thực đơn / <span className="font-medium text-ink">{product.name}</span>
      </div>
      <div className="grid gap-9 md:grid-cols-2">
        <div className="flex flex-col gap-3">
          <div className="relative h-72 overflow-hidden rounded-card bg-surface-muted md:h-[420px]">
            {product.images[activeImage] ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={product.images[activeImage].publicUrl} alt={product.name} className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full items-center justify-center text-ink-faint">Chưa có ảnh</div>
            )}
          </div>
          {product.images.length > 1 && (
            <div className="grid grid-cols-4 gap-3">
              {product.images.map((img, i) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setActiveImage(i)}
                  className={`relative h-[88px] overflow-hidden rounded-[10px] ${i === activeImage ? "outline outline-2 outline-brand-600" : ""}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={img.publicUrl} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-2.5">
            <Tag tone="brand" className="w-fit">
              Nấu trong ngày
            </Tag>
            <h1 className="text-[28px] font-bold leading-tight tracking-tight md:text-[32px]">{product.name}</h1>
            <div className="flex items-baseline gap-3">
              <div className="text-3xl font-bold text-brand-800">
                {selectedSellOption ? `${selectedSellOption.price.toLocaleString("vi-VN")}đ` : "Chọn lựa chọn để xem giá"}
              </div>
            </div>
          </div>

          {product.description && <p className="text-[15px] leading-relaxed text-ink-muted">{product.description}</p>}

          {product.variants.length > 0 && (
            <div className="flex flex-col gap-2.5">
              <div className="text-sm font-semibold">Biến thể</div>
              <div className="flex flex-wrap gap-2.5">
                {product.variants.map((v) => (
                  <Chip
                    key={v.id}
                    active={variantId === v.id}
                    disabled={v.availabilityStatus === "OUT_OF_STOCK"}
                    onClick={() => setVariantId(v.id)}
                    className="disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {v.name}
                  </Chip>
                ))}
              </div>
            </div>
          )}

          {product.packages.length > 0 && (
            <div className="flex flex-col gap-2.5">
              <div className="text-sm font-semibold">Quy cách</div>
              <div className="flex flex-wrap gap-2.5">
                {product.packages.map((p) => (
                  <Chip key={p.id} active={packageId === p.id} onClick={() => setPackageId(p.id)}>
                    {p.label}
                  </Chip>
                ))}
              </div>
            </div>
          )}

          <div className="hidden items-center gap-3.5 pt-1 md:flex">
            <QuantityStepper value={quantity} onChange={(v) => setQuantity(Math.max(1, v))} min={1} size="lg" />
            <Button
              variant="accent"
              size="lg"
              className="flex-1"
              disabled={!canAddToCart}
              onClick={() => {
                if (!selectedSellOption) return;
                addItem({
                  sellOptionId: selectedSellOption.id,
                  productName: product.name,
                  variantLabel: selectedSellOption.variantName ?? undefined,
                  packageLabel: selectedSellOption.packageLabel ?? undefined,
                  unitPrice: selectedSellOption.price,
                  quantity,
                });
              }}
            >
              Thêm vào giỏ {selectedSellOption ? `· ${subtotal.toLocaleString("vi-VN")}đ` : ""}
            </Button>
          </div>

          <div className="hidden flex-wrap gap-7 border-t border-line pt-4 text-[13px] text-ink-muted md:flex">
            <div>Miễn phí giao trong 5km</div>
            <div>Giao 2 khung giờ: 10–11h, 17–18h</div>
          </div>
        </div>
      </div>

      {/* CTA sticky đáy màn hình trên mobile (theo thiết kế) */}
      <div className="fixed inset-x-0 bottom-[64px] z-10 flex items-center gap-3 border-t border-line bg-white p-3 md:hidden">
        <QuantityStepper value={quantity} onChange={(v) => setQuantity(Math.max(1, v))} min={1} />
        <Button
          variant="accent"
          fullWidth
          disabled={!canAddToCart}
          onClick={() => {
            if (!selectedSellOption) return;
            addItem({
              sellOptionId: selectedSellOption.id,
              productName: product.name,
              variantLabel: selectedSellOption.variantName ?? undefined,
              packageLabel: selectedSellOption.packageLabel ?? undefined,
              unitPrice: selectedSellOption.price,
              quantity,
            });
          }}
        >
          Thêm vào giỏ
        </Button>
      </div>
    </div>
  );
}
