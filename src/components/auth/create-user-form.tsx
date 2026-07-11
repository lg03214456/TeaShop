"use client";

import { useActionState, useEffect, useRef } from "react";
import { createManagedUserAction, type AccountCreateState } from "@/features/auth/actions";
import { roleLabels } from "@/features/auth/access-control";
import type { RoleCode } from "@/features/auth/types";

const roleCodes: RoleCode[] = ["super_admin", "admin", "project_manager", "sales", "assistant", "owner"];
const initialState: AccountCreateState = { status: "idle", message: "" };

export function CreateUserForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction, pending] = useActionState(createManagedUserAction, initialState);

  useEffect(() => {
    if (state.status === "success") formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="grid gap-4 p-5 sm:grid-cols-2 sm:p-6 lg:grid-cols-[1fr_1.25fr_1fr_1fr_auto] lg:items-end">
      <label className="block"><span className="text-xs font-bold text-[#665d4e]">使用者名稱</span><input name="displayName" required minLength={2} maxLength={50} className="mt-2 w-full rounded-xl border border-[#d1c19e] bg-white px-3.5 py-3 text-sm outline-none focus:border-[#285b39] focus:ring-4 focus:ring-[#285b39]/10" placeholder="例如：王小明" /></label>
      <label className="block"><span className="text-xs font-bold text-[#665d4e]">Email</span><input name="email" type="email" required autoComplete="off" className="mt-2 w-full rounded-xl border border-[#d1c19e] bg-white px-3.5 py-3 text-sm outline-none focus:border-[#285b39] focus:ring-4 focus:ring-[#285b39]/10" placeholder="name@company.com" /></label>
      <label className="block"><span className="text-xs font-bold text-[#665d4e]">暫時密碼</span><input name="password" type="password" required minLength={8} maxLength={72} autoComplete="new-password" className="mt-2 w-full rounded-xl border border-[#d1c19e] bg-white px-3.5 py-3 text-sm outline-none focus:border-[#285b39] focus:ring-4 focus:ring-[#285b39]/10" placeholder="至少 8 個字元" /></label>
      <label className="block"><span className="text-xs font-bold text-[#665d4e]">初始角色</span><select name="roleCode" defaultValue="sales" className="mt-2 w-full rounded-xl border border-[#d1c19e] bg-white px-3.5 py-3 text-sm font-semibold text-[#31543a] outline-none focus:border-[#285b39] focus:ring-4 focus:ring-[#285b39]/10">{roleCodes.map((code) => <option key={code} value={code}>{roleLabels[code]}</option>)}</select></label>
      <button type="submit" disabled={pending} className="rounded-xl bg-[#285b39] px-5 py-3 text-sm font-bold text-white shadow-lg shadow-[#285b39]/15 transition hover:bg-[#214d30] disabled:cursor-wait disabled:opacity-60">{pending ? "建立中…" : "新增帳號"}</button>
      {state.message && <p role="status" className={`sm:col-span-2 lg:col-span-5 rounded-xl px-4 py-3 text-sm ${state.status === "success" ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>{state.message}</p>}
    </form>
  );
}
