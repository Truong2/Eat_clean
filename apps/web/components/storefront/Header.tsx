"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShoppingOutlined } from "@ant-design/icons";
import { useCart } from "../../hooks/useCart";
import { cn } from "../../lib/cn";

const NAV_LINKS = [
  { href: "/", label: "Thực đơn" },
  { href: "/contact", label: "Liên hệ" },
];

export function StorefrontHeader() {
  const pathname = usePathname();
  const { items } = useCart();
  const count = items.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <header className="sticky top-0 z-20 border-b border-line bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 md:px-8">
        <Link href="/" className="flex items-center gap-3">
          <span className="h-[34px] w-[34px] rounded-[10px] bg-brand-600" />
          <span className="text-lg font-bold tracking-tight">EAT CLEAN</span>
        </Link>
        <nav className="hidden items-center gap-7 text-[15px] font-medium md:flex">
          {NAV_LINKS.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "border-b-2 pb-0.5 transition-colors",
                  active ? "border-brand-600 text-brand-600" : "border-transparent text-ink-muted hover:text-ink",
                )}
              >
                {link.label}
              </Link>
            );
          })}
          {/* Combo tuần / Giao hàng: mục thông tin, chưa có trang riêng — giữ vị trí theo design, chưa gắn route */}
          <span className="cursor-default text-ink-faint">Combo tuần</span>
          <span className="cursor-default text-ink-faint">Giao hàng</span>
        </nav>
        <Link
          href="/cart"
          className="flex items-center gap-2.5 rounded-full border border-brand-200 bg-brand-100 px-4 py-2.5"
        >
          <ShoppingOutlined className="text-brand-600" />
          <span className="hidden text-sm font-semibold text-brand-800 sm:inline">Giỏ hàng</span>
          <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-accent-600 px-1 text-xs font-semibold text-white">
            {count}
          </span>
        </Link>
      </div>
    </header>
  );
}
