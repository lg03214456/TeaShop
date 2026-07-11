"use client";

import { useActionState, useState } from "react";
import { updateRolePermissionsAction, type PermissionUpdateState } from "@/features/auth/actions";
import type { ManagedRole, PermissionCode, PermissionDefinition } from "@/features/auth/types";

const initialState: PermissionUpdateState = { status: "idle", message: "" };
const protectedCodes = new Set<PermissionCode>(["users.manage", "roles.manage"]);

export function RolePermissionForm({ role, permissions }: { role: ManagedRole; permissions: PermissionDefinition[] }) {
  const isSuperAdmin = role.code === "super_admin";
  const [selected, setSelected] = useState<PermissionCode[]>(role.permissionCodes);
  const [state, formAction, pending] = useActionState(updateRolePermissionsAction, initialState);
  const categories = [...new Set(permissions.map((permission) => permission.category))];

  const toggle = (code: PermissionCode) => {
    setSelected((current) => current.includes(code) ? current.filter((item) => item !== code) : [...current, code]);
  };

  return (
    <form action={formAction} className="overflow-hidden rounded-3xl border border-[#d2c29e] bg-[#fffdf8] shadow-lg shadow-[#705729]/5">
      <input type="hidden" name="roleCode" value={role.code} />
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-[#e4d9c1] bg-[#faf5ea] px-5 py-4">
        <div><div className="flex items-center gap-2"><h2 className="text-lg font-black text-[#244c32]">{role.name}</h2>{role.isDefault && <span className="rounded-full bg-[#e1eadf] px-2 py-0.5 text-[10px] font-bold text-[#285b39]">預設角色</span>}</div><p className="mt-1 text-xs text-[#817664]">{role.description || "尚無角色說明"}</p></div>
        <span className="rounded-full border border-[#d5c49f] bg-white px-3 py-1 text-xs font-bold text-[#755f37]">{isSuperAdmin ? permissions.length : selected.length} 項權限</span>
      </header>

      <div className="space-y-5 p-5">
        {categories.map((category) => (
          <fieldset key={category}><legend className="mb-2 text-xs font-black tracking-wide text-[#8c6d3b]">{category}</legend><div className="grid gap-2 sm:grid-cols-2">{permissions.filter((permission) => permission.category === category).map((permission) => {
            const locked = isSuperAdmin || protectedCodes.has(permission.code);
            const checked = isSuperAdmin || selected.includes(permission.code);
            return <label key={permission.id} className={`flex gap-3 rounded-xl border p-3 transition ${checked ? "border-[#9eb89e] bg-[#edf4ea]" : "border-[#e2d8c2] bg-white"} ${locked && !isSuperAdmin ? "opacity-45" : "cursor-pointer"}`}><input type="checkbox" name="permissionCodes" value={permission.code} checked={checked} disabled={locked} onChange={() => toggle(permission.code)} className="mt-0.5 size-4 accent-[#285b39]" /><span><span className="block text-sm font-bold text-[#3c4439]">{permission.name}</span><span className="mt-1 block text-[11px] leading-4 text-[#8a8173]">{permission.description}</span></span></label>;
          })}</div></fieldset>
        ))}
      </div>

      <footer className="border-t border-[#e4d9c1] px-5 py-4">
        {isSuperAdmin ? <p className="rounded-xl bg-[#e7efe7] px-4 py-3 text-sm font-semibold text-[#285b39]">Super Admin 永久擁有全部權限，無法在此取消。</p> : <button type="submit" disabled={pending} className="w-full rounded-xl bg-[#285b39] py-3 text-sm font-bold text-white transition hover:bg-[#214d30] disabled:cursor-wait disabled:opacity-60">{pending ? "儲存中…" : "儲存角色權限"}</button>}
        {!isSuperAdmin && state.message && <p role="status" className={`mt-3 rounded-xl px-4 py-3 text-sm ${state.status === "success" ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>{state.message}</p>}
      </footer>
    </form>
  );
}
