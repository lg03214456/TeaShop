import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/login-form";
import { getCurrentAuthContext } from "@/features/auth/service";

export default async function LoginPage() {
  const auth = await getCurrentAuthContext().catch(() => null);
  if (auth) redirect("/");

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f3ecdf] p-5">
      <section className="w-full max-w-md overflow-hidden rounded-[2rem] border border-[#d5c6a6] bg-[#fffdf8] shadow-2xl shadow-[#705729]/10">
        <div className="bg-[#173f35] px-8 py-9 text-white"><div className="flex items-center gap-3"><span className="flex size-12 items-center justify-center rounded-2xl bg-white/10 text-xl">茶</span><div><p className="text-xl font-semibold">茶葉樣品系統</p><p className="mt-1 text-xs uppercase tracking-[0.18em] text-white/55">Customer Data System</p></div></div></div>
        <div className="p-8"><p className="text-sm font-semibold text-[#285b39]">歡迎回來</p><h1 className="mt-2 text-3xl font-bold tracking-tight text-[#302d26]">登入管理系統</h1><p className="mt-3 text-sm leading-6 text-[#756f63]">請使用管理者建立的帳號登入；系統會依您的角色顯示可使用的功能。</p><LoginForm /></div>
      </section>
    </main>
  );
}
