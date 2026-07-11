"use client";

import Link from "next/link";
import { signOutAction } from "@/features/auth/actions";
import { roleLabels } from "@/features/auth/access-control";
import type { RoleCode } from "@/features/auth/types";

export function AuthenticatedUserMenu({
  displayName,
  email,
  role,
  showAdminLinks = true,
}: {
  displayName: string;
  email: string;
  role: RoleCode;
  showAdminLinks?: boolean;
}) {
  return (
    <div className="fixed right-3 top-14 z-[80] flex items-center gap-3 rounded-2xl border border-[#cbb88b] bg-[#fffdf8]/95 px-3 py-2 shadow-lg backdrop-blur md:top-3">
      <div className="min-w-0 text-right leading-tight">
        <p className="max-w-32 truncate text-xs font-bold text-[#2f4f35]">{displayName}</p>
        <p className="text-[10px] text-[#887d69]" title={email}>{roleLabels[role]}</p>
      </div>
      {showAdminLinks && role === "super_admin" && (
        <>
          <Link href="/admin/users" className="rounded-full border border-[#d8c9a6] px-3 py-1.5 text-xs font-semibold text-[#285b39] transition hover:bg-[#f2eadb]">帳號管理</Link>
          <Link href="/admin/roles" className="rounded-full border border-[#d8c9a6] px-3 py-1.5 text-xs font-semibold text-[#285b39] transition hover:bg-[#f2eadb]">權限設定</Link>
          <Link href="/admin/settings" className="rounded-full border border-[#d8c9a6] px-3 py-1.5 text-xs font-semibold text-[#285b39] transition hover:bg-[#f2eadb]">系統選項</Link>
        </>
      )}
      <form action={signOutAction}>
        <button type="submit" className="rounded-full border border-[#d8c9a6] px-3 py-1.5 text-xs font-semibold text-[#6c604c] transition hover:bg-[#f2eadb]">登出</button>
      </form>
    </div>
  );
}
