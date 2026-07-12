"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createClient } from "@/lib/supabase/client";
import { loginSchema, type LoginInput } from "@/features/auth/schema";

export function LoginForm() {
  const router = useRouter();
  const [authError, setAuthError] = useState("");
  const [isEnteringSystem, setIsEnteringSystem] = useState(false);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = async (input: LoginInput) => {
    setAuthError("");
    const { error } = await createClient().auth.signInWithPassword(input);
    if (error) {
      setAuthError("帳號或密碼錯誤，請重新確認。");
      return;
    }
    setIsEnteringSystem(true);
    router.replace("/");
    router.refresh();
  };
  const isBusy = isSubmitting || isEnteringSystem;

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-5">
      <label className="block"><span className="text-sm font-semibold text-[#49443a]">Email</span><input type="email" autoComplete="email" {...register("email")} className="mt-2 w-full rounded-xl border border-[#d5c6a6] bg-[#fffdf8] px-4 py-3.5 outline-none transition focus:border-[#285b39] focus:ring-4 focus:ring-[#285b39]/10" placeholder="name@company.com" />{errors.email && <span className="mt-1 block text-xs text-rose-700">{errors.email.message}</span>}</label>
      <label className="block"><span className="text-sm font-semibold text-[#49443a]">密碼</span><input type="password" autoComplete="current-password" {...register("password")} className="mt-2 w-full rounded-xl border border-[#d5c6a6] bg-[#fffdf8] px-4 py-3.5 outline-none transition focus:border-[#285b39] focus:ring-4 focus:ring-[#285b39]/10" placeholder="請輸入密碼" />{errors.password && <span className="mt-1 block text-xs text-rose-700">{errors.password.message}</span>}</label>
      {authError && <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{authError}</p>}
      {isEnteringSystem && <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-700">登入成功，正在載入系統資料…</p>}
      <button type="submit" disabled={isBusy} className="w-full rounded-xl bg-[#285b39] py-3.5 font-semibold text-white shadow-lg shadow-[#285b39]/15 transition hover:bg-[#214d30] disabled:cursor-wait disabled:opacity-60">{isEnteringSystem ? "正在進入系統…" : isSubmitting ? "登入中…" : "登入系統"}</button>
    </form>
  );
}
