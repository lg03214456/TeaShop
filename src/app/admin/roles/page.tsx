import Link from "next/link";
import { redirect } from "next/navigation";
import { BackButton } from "@/components/layout/back-button";
import { RolePermissionForm } from "@/components/auth/role-permission-form";
import { getCurrentAuthContext, getManagedRolesAndPermissions } from "@/features/auth/service";

export default async function RoleManagementPage() {
  const auth = await getCurrentAuthContext();
  if (!auth) redirect("/login");
  if (!auth.roles.some((role) => role.code === "super_admin")) redirect("/unauthorized");

  const { roles, permissions } = await getManagedRolesAndPermissions();

  return (
    <main className="min-h-screen bg-[#f3ecdf] px-4 py-8 text-[#332f28] sm:px-6">
      <div className="mx-auto max-w-7xl">
        <header className="flex flex-col gap-5 border-b border-[#ccb98d] pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-bold tracking-[0.16em] text-[#987541]">SUPER ADMIN</p>
            <h1 className="mt-2 text-3xl font-black text-[#173f35]">角色權限設定</h1>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-[#756d5f]">設定每個角色可查看的模組與可執行的資料動作，用於測試不同職務的操作情境。</p>
          </div>
          <div className="flex gap-2">
            <Link href="/admin/users" className="rounded-xl border border-[#bca779] bg-[#fffdf8] px-4 py-2.5 text-sm font-bold text-[#285b39]">
              帳號管理
            </Link>
            <BackButton fallbackHref="/" className="rounded-xl bg-[#285b39] px-4 py-2.5 text-sm font-bold text-white">
              返回上一頁
            </BackButton>
          </div>
        </header>

        <aside className="mt-5 rounded-2xl border border-[#d8c49a] bg-[#fff8e8] px-5 py-4 text-sm leading-6 text-[#6c5b3f]">
          勾選權限後會立即影響該角色可使用的功能。Super Admin 權限受保護，不在此頁調整。
        </aside>

        <section className="mt-6 grid gap-5 xl:grid-cols-2">
          {roles.map((role) => <RolePermissionForm key={role.id} role={role} permissions={permissions} />)}
        </section>
      </div>
    </main>
  );
}
