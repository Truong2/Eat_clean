"use client";

import { FacebookFilled, PhoneFilled } from "@ant-design/icons";
import { useStorefrontConfig } from "../../hooks/useStorefrontConfig";

export function ContactFooter() {
  const { data: config } = useStorefrontConfig();
  if (!config) return null;

  return (
    <footer className="bg-brand-800">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-9 md:flex-row md:items-center md:justify-between md:px-8">
        <div className="flex max-w-md flex-col gap-3">
          <div className="flex items-center gap-2.5">
            <span className="h-[30px] w-[30px] rounded-[9px] bg-brand-100" />
            <span className="text-[17px] font-bold text-white">EAT CLEAN</span>
          </div>
          <p className="text-sm leading-relaxed text-brand-200">
            {config.storeLocation} · Giao trong bán kính {config.freeDeliveryRadiusKm}km, miễn phí giao hàng. Nhận đơn
            7h–20h hằng ngày, nấu và giao trong ngày.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2.5 md:flex md:items-center md:gap-3.5">
          {config.facebookUrl && (
            <a
              href={config.facebookUrl}
              target="_blank"
              rel="noreferrer"
              className="flex min-h-[68px] flex-col justify-center gap-2 rounded-xl bg-brand-600 p-3.5 md:min-h-11 md:flex-row md:items-center"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-100 text-brand-800 md:h-[34px] md:w-[34px]">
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
              className="flex min-h-[68px] flex-col justify-center gap-2 rounded-xl bg-brand-600 p-3.5 md:min-h-11 md:flex-row md:items-center"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-100 text-xs font-bold text-brand-800 md:h-[34px] md:w-[34px]">
                Zalo
              </span>
              <span className="text-[13px] font-semibold text-white">Chat Zalo</span>
            </a>
          )}
          {config.phone && (
            <a
              href={`tel:${config.phone}`}
              className="flex min-h-[68px] flex-col justify-center gap-2 rounded-xl bg-accent-600 p-3.5 md:min-h-11 md:flex-row md:items-center"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-accent-600 md:h-[34px] md:w-[34px]">
                <PhoneFilled />
              </span>
              <span className="text-[13px] font-semibold text-white">{config.phone}</span>
            </a>
          )}
        </div>
      </div>
    </footer>
  );
}
