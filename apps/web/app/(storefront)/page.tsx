"use client";

import Link from "next/link";
import { Skeleton } from "antd";
import { useProducts } from "../../hooks/useProducts";
import { ProductCard } from "../../components/storefront/ProductCard";
import { Chip } from "../../components/ui/Chip";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";

// Danh mục lọc theo thiết kế gốc — BE hiện chưa có trường category trên Product,
// nên tạm thời chỉ "Tất cả" có tác dụng lọc thật; các chip còn lại giữ vị trí UI cho lần mở rộng schema sau.
const CATEGORY_CHIPS = ["Tất cả", "Cơm hộp", "Salad", "Nước ép", "Combo 7 ngày"];

export default function HomePage() {
  const { data: products, isLoading } = useProducts();

  return (
    <div className="flex flex-col gap-8">
      <section className="grid gap-6 overflow-hidden rounded-card-lg bg-brand-800 md:grid-cols-[1.15fr_.85fr]">
        <div className="flex flex-col items-start gap-4 p-8 md:p-11">
          <div className="font-mono text-xs uppercase tracking-[0.14em] text-brand-200">Giao trong bán kính 5km</div>
          <h1 className="text-3xl font-bold leading-tight text-white md:text-[40px]">
            Bữa eat clean nấu sẵn,
            <br />
            đến tay còn ấm
          </h1>
          <p className="max-w-md text-[15px] leading-relaxed text-brand-200 md:text-base">
            Thực phẩm sạch, chế biến trong ngày. Đặt trước 20h, giao khu vực Song Liễu và các xã lân cận trong 5km,
            miễn phí giao hàng.
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <a href="#thuc-don">
              <Button variant="accent" size="lg">
                Đặt món ngay
              </Button>
            </a>
            <Button variant="outline" className="border-brand-600 bg-transparent text-brand-100 hover:bg-brand-600/40">
              Xem combo tuần
            </Button>
          </div>
        </div>
        <div className="hidden min-h-[260px] items-center justify-center md:flex" />
      </section>

      <section id="thuc-don" className="flex flex-col gap-5">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {CATEGORY_CHIPS.map((label, i) => (
            <Chip key={label} active={i === 0}>
              {label}
            </Chip>
          ))}
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} active paragraph={{ rows: 2 }} />
            ))}
          </div>
        ) : !products?.length ? (
          <EmptyState title="Chưa có sản phẩm nào" description="Cửa hàng đang cập nhật thực đơn, quay lại sau nhé." />
        ) : (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      <section className="md:hidden">
        <Link href="/contact" className="text-sm font-semibold text-brand-600">
          Xem thông tin liên hệ & khu vực giao hàng →
        </Link>
      </section>
    </div>
  );
}
