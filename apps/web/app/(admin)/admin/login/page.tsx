"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { adminLoginSchema, type AdminLoginInput } from "@eat-clean/shared-types";
import { adminLogin } from "../../../../lib/api/admin-auth";
import { ApiError } from "../../../../lib/api/client";
import { Button } from "../../../../components/ui/Button";
import { FormField, Input } from "../../../../components/ui/Field";

function LoginForm() {
  const router = useRouter();
  const next = useSearchParams().get("next") ?? "/admin";
  const [formError, setFormError] = useState<string | null>(null);

  const { control, handleSubmit } = useForm<AdminLoginInput>({ resolver: zodResolver(adminLoginSchema) });

  const loginMutation = useMutation({
    mutationFn: adminLogin,
    onSuccess: () => router.push(next),
    onError: (error) => setFormError(error instanceof ApiError ? error.message : "Đăng nhập thất bại"),
  });

  return (
    <div className="w-full max-w-[420px] rounded-2xl bg-paper p-8">
      <div className="mb-5 flex items-center gap-2.5">
        <span className="h-8 w-8 rounded-[9px] bg-brand-600" />
        <span className="text-[17px] font-bold">EAT CLEAN · ADMIN</span>
      </div>
      <h1 className="mb-4 text-[22px] font-bold">Đăng nhập quản trị</h1>

      {formError && (
        <div className="mb-4 flex gap-2.5 rounded-lg border border-danger-border bg-danger-bg p-3.5">
          <span className="flex h-[18px] w-[18px] flex-none items-center justify-center rounded-full bg-danger text-[11px] font-bold text-white">
            !
          </span>
          <p className="text-[13px] leading-relaxed text-danger-text">{formError}</p>
        </div>
      )}

      <form
        onSubmit={handleSubmit((data) => {
          setFormError(null);
          loginMutation.mutate(data);
        })}
        className="flex flex-col gap-4"
      >
        <FormField label="Email hoặc tên đăng nhập">
          <Controller
            name="loginName"
            control={control}
            render={({ field }) => <Input {...field} placeholder="admin@eatclean.vn" />}
          />
        </FormField>
        <FormField label="Mật khẩu">
          <Controller
            name="password"
            control={control}
            render={({ field }) => <Input {...field} type="password" placeholder="••••••••" />}
          />
        </FormField>
        <Button type="submit" variant="brand" size="lg" fullWidth loading={loginMutation.isPending}>
          Đăng nhập
        </Button>
      </form>
      <p className="mt-4 text-center text-[13px] text-ink-muted">Quên mật khẩu? Liên hệ quản trị viên chính.</p>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-brand-800 p-5">
      <Suspense fallback={null}>
        <LoginForm />
      </Suspense>
    </div>
  );
}
