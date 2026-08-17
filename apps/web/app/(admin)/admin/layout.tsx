"use client";

import { useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { CloseOutlined, MenuOutlined } from "@ant-design/icons";
import { AdminSidebar } from "../../../components/admin/Sidebar";
import { NotificationBell } from "../../../components/admin/NotificationBell";

const TITLES: Record<string, string> = {
  "/admin": "Tổng quan",
  "/admin/orders": "Đơn hàng",
  "/admin/products": "Sản phẩm",
  "/admin/payment-settings": "Thanh toán QR",
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);

  if (pathname === "/admin/login") return <>{children}</>;

  const title =
    TITLES[pathname] ??
    (pathname.startsWith("/admin/orders")
      ? "Đơn hàng"
      : pathname.startsWith("/admin/products")
        ? "Sản phẩm"
        : "Eat Clean Admin");

  return (
    <div className="min-h-screen bg-cream md:flex">
      {/* Sidebar desktop */}
      <div className="hidden md:block md:w-[248px] md:flex-none">
        <div className="fixed h-screen w-[248px]">
          <AdminSidebar />
        </div>
      </div>

      {/* Topbar mobile */}
      <div className="flex items-center justify-between bg-brand-900 px-3.5 py-3 md:hidden">
        <button
          type="button"
          aria-label="Mở menu"
          className="flex h-11 w-11 items-center justify-center text-white"
          onClick={() => setDrawerOpen(true)}
        >
          <MenuOutlined />
        </button>
        <div className="text-sm font-semibold text-white">{title}</div>
        <NotificationBell dark />
      </div>

      {/* Drawer mobile */}
      {drawerOpen && (
        <div className="fixed inset-0 z-30 md:hidden">
          <button
            aria-label="Đóng menu"
            className="absolute inset-0 bg-black/40"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="absolute left-0 top-0 h-full w-[240px]">
            <div className="flex justify-end bg-brand-900 p-2">
              <button
                type="button"
                aria-label="Đóng"
                className="flex h-9 w-9 items-center justify-center text-white"
                onClick={() => setDrawerOpen(false)}
              >
                <CloseOutlined />
              </button>
            </div>
            <div className="h-[calc(100%-52px)]">
              <AdminSidebar onNavigate={() => setDrawerOpen(false)} />
            </div>
          </div>
        </div>
      )}

      <main className="flex-1 md:ml-[248px]">
        <div className="mx-auto max-w-[1200px] px-4 py-5 md:px-8 md:py-7">{children}</div>
      </main>
    </div>
  );
}
