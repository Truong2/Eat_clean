"use client";

import { useRef, useState } from "react";
import { message } from "antd";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getActiveQrConfig, uploadQrConfig } from "../../../../lib/api/payments";
import { ApiError } from "../../../../lib/api/client";
import { Button } from "../../../../components/ui/Button";

const MAX_SIZE_MB = 2;
const ALLOWED_TYPES = ["image/png", "image/jpeg"];

export default function AdminPaymentSettingsPage() {
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const { data: qrConfig, isLoading } = useQuery({ queryKey: ["admin-qr-config"], queryFn: getActiveQrConfig });

  const uploadMutation = useMutation({
    mutationFn: uploadQrConfig,
    onSuccess: () => {
      message.success("Đã cập nhật QR thanh toán");
      queryClient.invalidateQueries({ queryKey: ["admin-qr-config"] });
    },
    onError: (error) => message.error(error instanceof ApiError ? error.message : "Cập nhật thất bại"),
  });

  function handleFile(file: File | undefined) {
    if (!file) return;
    if (!ALLOWED_TYPES.includes(file.type)) {
      setValidationError(`${file.name} không hợp lệ: chỉ nhận PNG hoặc JPG dưới ${MAX_SIZE_MB}MB.`);
      return;
    }
    if (file.size > MAX_SIZE_MB * 1024 * 1024) {
      setValidationError(`${file.name} không hợp lệ: chỉ nhận PNG hoặc JPG dưới ${MAX_SIZE_MB}MB.`);
      return;
    }
    setValidationError(null);
    uploadMutation.mutate(file);
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-2xl font-bold">Thanh toán QR</div>
          <div className="text-sm text-ink-muted">Mã QR hiển thị cho khách ở bước thanh toán.</div>
        </div>
        <div className="flex items-center gap-2.5 rounded-control border border-line bg-white px-3.5 py-2.5">
          <span className="h-[22px] w-10 rounded-full bg-brand-600 p-[2px]">
            <span className="ml-auto block h-[18px] w-[18px] rounded-full bg-white" />
          </span>
          <span className="text-sm font-semibold">{qrConfig?.isActive ? "Đang kích hoạt" : "Chưa kích hoạt"}</span>
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <div className="flex flex-col gap-3.5 rounded-xl border border-line bg-white p-5 md:p-[22px]">
          <div className="text-[15px] font-semibold">Tải ảnh QR</div>
          <div
            className={`flex flex-col items-center gap-2.5 rounded-xl border-[1.5px] border-dashed p-8 md:p-11 ${
              dragOver ? "border-brand-600 bg-brand-100" : "border-brand-200 bg-[#F7FBF8]"
            }`}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              handleFile(e.dataTransfer.files?.[0]);
            }}
          >
            <span className="h-10 w-10 rounded-[10px] bg-brand-100" />
            <div className="text-[15px] font-semibold">Kéo & thả ảnh QR vào đây</div>
            <div className="text-[13px] text-ink-muted">PNG hoặc JPG · tối đa {MAX_SIZE_MB}MB</div>
            <Button variant="outline-brand" onClick={() => fileInputRef.current?.click()} loading={uploadMutation.isPending}>
              Chọn từ máy
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg"
              className="hidden"
              onChange={(e) => handleFile(e.target.files?.[0])}
            />
          </div>
          {validationError && (
            <div className="flex gap-2.5 rounded-lg border border-danger-border bg-danger-bg p-3.5">
              <span className="flex h-[18px] w-[18px] flex-none items-center justify-center rounded-full bg-danger text-[11px] font-bold text-white">
                !
              </span>
              <p className="text-[13px] leading-relaxed text-danger-text">{validationError}</p>
            </div>
          )}
        </div>

        <div className="flex flex-col items-center gap-3.5 rounded-xl border border-line bg-white p-5 md:p-[22px]">
          <div className="w-full text-[15px] font-semibold">Preview khách nhìn thấy</div>
          {isLoading ? (
            <div className="h-[280px] w-[280px] animate-pulse rounded-xl bg-surface-muted" />
          ) : qrConfig?.imageUrl ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={qrConfig.imageUrl} alt="QR hiện tại" className="h-[280px] w-[280px] rounded-xl border border-line object-contain" />
              {qrConfig.activatedAt && (
                <div className="text-[13px] text-ink-muted">
                  Cập nhật lần cuối {new Date(qrConfig.activatedAt).toLocaleDateString("vi-VN")}
                </div>
              )}
            </>
          ) : (
            <div className="flex h-[280px] w-[280px] items-center justify-center rounded-xl border border-dashed border-line-strong text-sm text-ink-faint">
              Chưa có ảnh QR
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
