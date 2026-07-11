import { redirect } from "next/navigation";
import { BackButton } from "@/components/layout/back-button";
import { CreateUserForm } from "@/components/auth/create-user-form";
import { UserRoleSelect } from "@/components/auth/user-role-select";
import { getCurrentAuthContext, getManagedUsers } from "@/features/auth/service";

function formatDate(value: string | null) {
  if (!value) return "尚未登入";
  return new Intl.DateTimeFormat("zh-TW", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Taipei" }).format(new Date(value));
}

export default async function UserManagementPage() {
  const auth = await getCurrentAuthContext();
  if (!auth) redirect("/login");
  if (!auth.roles.some((role) => role.code === "super_admin")) redirect("/unauthorized");

  const users = await getManagedUsers();

  return (
    <main className="min-h-screen bg-[#f3ecdf] px-4 py-8 text-[#332f28] sm:px-6">
      <div className="mx-auto max-w-6xl">
        <header className="flex flex-col gap-5 border-b border-[#ccb98d] pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-bold tracking-[0.16em] text-[#987541]">SUPER ADMIN</p>
            <h1 className="mt-2 text-3xl font-black text-[#173f35]">帳號管理</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-[#756d5f]">建立測試帳號並調整角色，用於驗證不同角色看到的功能與操作權限。</p>
          </div>
          <BackButton fallbackHref="/" className="inline-flex self-start rounded-xl border border-[#bca779] bg-[#fffdf8] px-4 py-2.5 text-sm font-bold text-[#285b39] transition hover:bg-white">
            返回上一頁
          </BackButton>
        </header>

        <section className="mt-6 overflow-hidden rounded-3xl border border-[#d2c29e] bg-[#fffdf8] shadow-xl shadow-[#705729]/5">
          <div className="border-b border-[#e3d8bf] px-5 py-4 sm:px-6">
            <h2 className="font-bold text-[#2b5036]">新增系統帳號</h2>
            <p className="mt-1 text-xs text-[#8a806f]">帳號會建立在 Supabase Authentication，並同步建立使用者角色。</p>
          </div>
          <CreateUserForm />
        </section>

        <section className="mt-6 overflow-hidden rounded-3xl border border-[#d2c29e] bg-[#fffdf8] shadow-xl shadow-[#705729]/5">
          <div className="flex items-center justify-between border-b border-[#e3d8bf] px-5 py-4 sm:px-6">
            <div>
              <h2 className="font-bold text-[#2b5036]">使用者清單</h2>
              <p className="mt-1 text-xs text-[#8a806f]">共 {users.length} 位使用者</p>
            </div>
            <span className="rounded-full bg-[#e7efe7] px-3 py-1 text-xs font-bold text-[#285b39]">角色可直接切換</span>
          </div>

          <div className="divide-y divide-[#ece3d1]">
            {users.map((user) => (
              <article key={user.id} className="grid gap-4 px-5 py-5 transition hover:bg-[#fbf7ee] sm:px-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)_13rem] lg:items-center">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="truncate font-bold text-[#332f28]">{user.displayName}</h3>
                    {user.id === auth.userId && <span className="shrink-0 rounded-full bg-[#285b39] px-2 py-0.5 text-[10px] font-bold text-white">目前帳號</span>}
                  </div>
                  <p className="mt-1 truncate text-sm text-[#776f61]">{user.email}</p>
                </div>
                <div>
                  <p className="text-[11px] font-bold text-[#9a8c75]">帳號狀態</p>
                  <p className={`mt-1 text-sm font-semibold ${user.isActive ? "text-emerald-700" : "text-rose-700"}`}>{user.isActive ? "啟用中" : "已停用"}</p>
                </div>
                <div>
                  <p className="text-[11px] font-bold text-[#9a8c75]">最後登入</p>
                  <p className="mt-1 text-sm text-[#5e584e]">{formatDate(user.lastSignInAt)}</p>
                </div>
                <UserRoleSelect userId={user.id} roleCode={user.roleCode} isCurrentUser={user.id === auth.userId} />
              </article>
            ))}
            {users.length === 0 && <p className="px-6 py-12 text-center text-sm text-[#817766]">目前尚未建立帳號。</p>}
          </div>
        </section>

        <aside className="mt-5 rounded-2xl border border-[#d8c49a] bg-[#fff8e8] px-5 py-4 text-sm leading-6 text-[#6c5b3f]">
          <strong>測試提醒：</strong>新增帳號後，可搭配首頁的 Super Admin 角色預覽或直接切換帳號測試權限。
        </aside>
      </div>
    </main>
  );
}
