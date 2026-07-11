import { redirect } from "next/navigation";
import { BackButton } from "@/components/layout/back-button";
import { CustomerForm } from "@/components/records/customer-form";
import { getCurrentAuthContext } from "@/features/auth/service";

export default async function NewCustomerPage({ searchParams }: { searchParams: Promise<{ mode?: string }> }) {
  const auth = await getCurrentAuthContext();
  if (!auth) redirect("/login");
  if (!auth.permissions.includes("records.create")) redirect("/unauthorized");

  const { mode: requestedMode } = await searchParams;
  const mode = requestedMode === "admin" ? "admin" : "quick";

  return (
    <main className="min-h-screen bg-[#f2eadc] px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-4xl">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-black tracking-[0.16em] text-[#987541]">{mode === "quick" ? "QUICK ENTRY" : "BACK OFFICE"}</p>
            <h1 className="mt-2 text-3xl font-black text-[#173f35]">新增廠家單據</h1>
          </div>
          <BackButton fallbackHref={`/?mode=${mode}`} className="rounded-xl border border-[#bca779] bg-[#fffdf8] px-4 py-2.5 text-sm font-bold text-[#285b39]">
            返回上一頁
          </BackButton>
        </div>

        <CustomerForm mode={mode} permissionCodes={auth.permissions} />
      </div>
    </main>
  );
}
