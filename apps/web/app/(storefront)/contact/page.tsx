"use client";

import { Skeleton } from "antd";
import { FacebookFilled, PhoneFilled } from "@ant-design/icons";
import { useStorefrontConfig } from "../../../hooks/useStorefrontConfig";

export default function ContactPage() {
  const { data: config, isLoading } = useStorefrontConfig();

  if (isLoading) return <Skeleton active paragraph={{ rows: 4 }} />;
  if (!config) return null;

  return (
    <div className="mx-auto max-w-xl">
      <div className="rounded-card-lg bg-brand-800 p-7 md:p-9">
        <div className="flex items-center gap-3">
          <span className="h-8 w-8 rounded-[10px] bg-brand-100" />
          <span className="text-lg font-bold text-white">EAT CLEAN</span>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-brand-200">
          {config.storeLocation} · Miễn phí giao trong bán kính {config.freeDeliveryRadiusKm}km · Nhận đơn 7h–20h hằng
          ngày.
        </p>

        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {config.facebookUrl && (
            <a
              href={config.facebookUrl}
              target="_blank"
              rel="noreferrer"
              className="flex min-h-[88px] flex-col justify-center gap-2 rounded-xl bg-brand-600 p-4"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-100 text-brand-800">
                <FacebookFilled />
              </span>
              <span className="text-[13px] font-semibold text-white">Facebook</span>
            </a>
          )}
          {config.zaloUrl && (
            <a
              href={config.zaloUrl}
              target="_blank"
              rel="noreferrer"
              className="flex min-h-[88px] flex-col justify-center gap-2 rounded-xl bg-brand-600 p-4"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-100 text-xs font-bold text-brand-800">
                Zalo
              </span>
              <span className="text-[13px] font-semibold text-white">Chat Zalo</span>
            </a>
          )}
          {config.phone && (
            <a href={`tel:${config.phone}`} className="flex min-h-[88px] flex-col justify-center gap-2 rounded-xl bg-accent-600 p-4">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-accent-600">
                <PhoneFilled />
              </span>
              <span className="text-[13px] font-semibold text-white">Gọi {config.phone}</span>
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
