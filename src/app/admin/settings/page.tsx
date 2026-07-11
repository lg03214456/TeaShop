import Link from "next/link";
import { redirect } from "next/navigation";
import { BackButton } from "@/components/layout/back-button";
import { SystemOptionsManager } from "@/components/settings/system-options-manager";
import { getSettingsAccess, listSystemOptions } from "@/features/settings/service";

export default async function SystemSettingsPage() {
  const access = await getSettingsAccess();
  if (!access.auth) redirect("/login");
  if (!access.canView) redirect("/unauthorized");

  const options = await listSystemOptions();

  return (
    <main className="min-h-screen bg-[#f3ecdf] px-4 py-8 text-[#332f28] sm:px-6">
      <div className="mx-auto max-w-7xl">
        <header className="flex flex-col gap-5 border-b border-[#ccb98d] pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-bold tracking-[0.16em] text-[#987541]">SYSTEM SETTINGS</p>
            <h1 className="mt-2 text-3xl font-black text-[#173f35]">系統選項設定</h1>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-[#756d5f]">
              集中管理各模組常用的選項類型，後續快速建檔、後台編輯、樣品管理與任務管理會逐步讀取這份設定。
            </p>
          </div>

          <div className="flex gap-2">
            <Link href="/admin/roles" className="rounded-xl border border-[#bca779] bg-[#fffdf8] px-4 py-2.5 text-sm font-bold text-[#285b39]">
              權限設定
            </Link>
            <BackButton fallbackHref="/" className="rounded-xl bg-[#285b39] px-4 py-2.5 text-sm font-bold text-white">
              返回上一頁
            </BackButton>
          </div>
        </header>

        <aside className="mt-5 rounded-2xl border border-[#d8c49a] bg-[#fff8e8] px-5 py-4 text-sm leading-6 text-[#6c5b3f]">
          <strong>目前第一版：</strong>支援「樣品分類、任務類型、客戶類型」的新增、編輯與停用。正式操作畫面會在後續逐一接上這些選項。
        </aside>

        <div className="mt-6">
          <SystemOptionsManager initialOptions={options} canManage={access.canManage} />
        </div>
      </div>
    </main>
  );
}
