import { BackButton } from "@/components/layout/back-button";

export default function UnauthorizedPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f3ecdf] p-5">
      <section className="max-w-md rounded-3xl border border-[#d5c6a6] bg-[#fffdf8] p-8 text-center shadow-xl">
        <p className="text-sm font-semibold text-amber-700">403 · 權限不足</p>
        <h1 className="mt-3 text-2xl font-bold text-[#302d26]">您無法開啟這個頁面</h1>
        <p className="mt-3 text-sm leading-6 text-[#756f63]">目前帳號沒有此功能的使用權限。如需調整，請聯絡系統管理者。</p>
        <BackButton fallbackHref="/" className="mt-6 inline-flex rounded-xl bg-[#285b39] px-5 py-3 text-sm font-semibold text-white">
          返回上一頁
        </BackButton>
      </section>
    </main>
  );
}
