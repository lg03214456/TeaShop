"use client";

import { useActionState } from "react";
import { updateUserRoleAction, type RoleUpdateState } from "@/features/auth/actions";
import { roleLabels } from "@/features/auth/access-control";
import type { RoleCode } from "@/features/auth/types";

const roleCodes: RoleCode[] = [
  "super_admin",
  "admin",
  "project_manager",
  "sales",
  "assistant",
  "owner",
];

const initialState: RoleUpdateState = { status: "idle", message: "" };

export function UserRoleSelect({ userId, roleCode, isCurrentUser }: { userId: string; roleCode: RoleCode | null; isCurrentUser: boolean }) {
  const [state, formAction, pending] = useActionState(updateUserRoleAction, initialState);

  return (
    <form action={formAction} className="min-w-48">
      <input type="hidden" name="userId" value={userId} />
      <select
        name="roleCode"
        defaultValue={roleCode ?? "sales"}
        disabled={pending || isCurrentUser}
        onChange={(event) => event.currentTarget.form?.requestSubmit()}
        aria-label="選擇帳號角色"
        className="w-full rounded-xl border border-[#ccb98d] bg-[#fffdf8] px-3 py-2.5 text-sm font-semibold text-[#31543a] outline-none transition focus:border-[#285b39] focus:ring-4 focus:ring-[#285b39]/10 disabled:cursor-not-allowed disabled:bg-[#eee8dc] disabled:text-[#978e7d]"
      >
        {roleCodes.map((code) => <option key={code} value={code}>{roleLabels[code]}</option>)}
      </select>
      {isCurrentUser && <p className="mt-1 text-[11px] text-[#8b7351]">目前登入帳號不可自行降權</p>}
      {pending && <p className="mt-1 text-[11px] text-[#617665]">更新中…</p>}
      {!pending && state.message && <p className={`mt-1 text-[11px] ${state.status === "success" ? "text-emerald-700" : "text-rose-700"}`}>{state.message}</p>}
    </form>
  );
}
