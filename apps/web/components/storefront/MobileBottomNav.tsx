"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AppstoreOutlined, PhoneOutlined, ShoppingOutlined } from "@ant-design/icons";
import { useCart } from "../../hooks/useCart";
import { cn } from "../../lib/cn";

const ITEMS = [
  { href: "/", label: "Thực đơn", icon: AppstoreOutlined },
  { href: "/cart", label: "Giỏ hàng", icon: ShoppingOutlined },
  { href: "/contact", label: "Liên hệ", icon: PhoneOutlined },
];

export function MobileBottomNav() {
  const pathname = usePathname();
  const { items } = useCart();
  const count = items.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-3 border-t border-line bg-white py-1.5 md:hidden">
      {ITEMS.map(({ href, label, icon: Icon }) => {
        const active = pathname === href;
        return (
          <Link key={href} href={href} className="relative flex min-h-touch flex-col items-center justify-center gap-1">
            <Icon className={cn("text-base", active ? "text-brand-600" : "text-ink-disabled")} />
            <span className={cn("text-[11px] font-medium", active ? "text-brand-800" : "text-ink-muted")}>{label}</span>
            {href === "/cart" && count > 0 && (
              <span className="absolute right-7 top-0 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-accent-600 px-1 text-[11px] font-semibold text-white">
                {count}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
