"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AppstoreOutlined, DashboardOutlined, LogoutOutlined, QrcodeOutlined, ShoppingOutlined } from "@ant-design/icons";
import { cn } from "../../lib/cn";
import { useCurrentAdmin } from "../../hooks/useCurrentAdmin";
import { useNotifications } from "../../hooks/useNotifications";
import { adminLogout } from "../../lib/api/admin-auth";

export const ADMIN_NAV = [
  { href: "/admin", label: "Tổng quan", icon: DashboardOutlined },
  { href: "/admin/orders", label: "Đơn hàng", icon: ShoppingOutlined },
  { href: "/admin/products", label: "Sản phẩm", icon: AppstoreOutlined },
  { href: "/admin/payment-settings", label: "Thanh toán QR", icon: QrcodeOutlined },
];

export function AdminSidebar({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const { data: adminData } = useCurrentAdmin();
  const { data: notifData } = useNotifications();
  const initials = (adminData?.admin?.loginName ?? "AD").slice(0, 2).toUpperCase();

  return (
    <div className="flex h-full flex-col gap-1.5 bg-brand-900 p-4">
      <Link href="/admin" className="flex items-center gap-2.5 px-2 pb-4">
        <span className="h-7 w-7 rounded-lg bg-brand-600" />
        <span className="text-[15px] font-bold text-white">EAT CLEAN</span>
      </Link>
      {ADMIN_NAV.map(({ href, label, icon: Icon }) => {
        const active = pathname === href;
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            className={cn(
              "flex items-center justify-between rounded-lg px-3.5 py-3 text-sm transition-colors",
              active ? "bg-brand-600 font-semibold text-white" : "text-brand-200 hover:bg-white/5",
            )}
          >
            <span className="flex items-center gap-2.5">
              <Icon />
              {label}
            </span>
            {href === "/admin/orders" && !!notifData?.unreadCount && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-accent-600 px-1.5 text-[11px] font-semibold text-white">
                {notifData.unreadCount}
              </span>
            )}
          </Link>
        );
      })}
      <div className="mt-auto flex items-center gap-2.5 border-t border-white/10 pt-3.5">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-600 text-[13px] font-semibold text-white">
          {initials}
        </span>
        <div className="min-w-0 flex-1">
          <div className="truncate text-[13px] font-medium text-white">{adminData?.admin?.loginName ?? "Quản trị viên"}</div>
          <div className="text-[11px] text-brand-200">Quản trị viên</div>
        </div>
        <button
          type="button"
          aria-label="Đăng xuất"
          className="text-brand-200 hover:text-white"
          onClick={async () => {
            await adminLogout();
            router.push("/admin/login");
          }}
        >
          <LogoutOutlined />
        </button>
      </div>
    </div>
  );
}
