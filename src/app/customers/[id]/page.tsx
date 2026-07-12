import { notFound, redirect } from "next/navigation";
import { CustomerForm } from "@/components/records/customer-form";
import { getCurrentAuthContext, getManagedRolesAndPermissionsForAuth } from "@/features/auth/service";
import { getCustomerForAuth } from "@/features/records/service";

const customerFormSections = ["detail", "business", "strategy"] as const;
type CustomerFormSection = (typeof customerFormSections)[number];

function getCustomerFormSection(value?: string): CustomerFormSection | undefined {
  return customerFormSections.find((section) => section === value);
}

export default async function CustomerDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string; previewRole?: string; returnTo?: string; section?: string }>;
}) {
  const auth = await getCurrentAuthContext();
  if (!auth) redirect("/login");
  if (!auth.permissions.includes("records.view")) redirect("/unauthorized");

  const [{ id }, { saved, previewRole, returnTo, section }] = await Promise.all([params, searchParams]);
  const customer = await getCustomerForAuth(auth, id);
  if (!customer) notFound();

  const rolePreviewOptions = auth.roles.some((role) => role.code === "super_admin")
    ? (await getManagedRolesAndPermissionsForAuth(auth)).roles.map((role) => ({
      code: role.code,
      name: role.name,
      permissionCodes: role.permissionCodes,
    }))
    : [];
  const preview = rolePreviewOptions.find((role) => role.code === previewRole);
  const effectivePermissionCodes = preview?.permissionCodes ?? auth.permissions;
  const showSavedMessage = saved === "1";
  const initialSection = getCustomerFormSection(section);

  return (
    <main className="min-h-screen bg-[#f2eadc] px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-4xl">
        <header className="mb-6 border-b border-[#cbb88b] pb-5">
          <div>
            <p className="text-xs font-black tracking-[0.16em] text-[#987541]">{customer.recordNo}</p>
            <h1 className="mt-2 text-3xl font-black text-[#173f35]">{customer.name}</h1>
            <p className="mt-2 text-sm text-[#756d5f]">快速建檔與後台編輯共用同一份廠家資料，可依權限編輯欄位。</p>
            {preview && (
              <p className="mt-2 rounded-full bg-[#fff8e8] px-3 py-1 text-xs font-bold text-[#8a6518]">
                Super Admin 角色預覽：目前以「{preview.name}」權限查看
              </p>
            )}
          </div>
        </header>

        {showSavedMessage && (
          <div role="status" className="mb-5 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm font-bold text-emerald-700 shadow-sm">
            資料已儲存成功。
          </div>
        )}

        <CustomerForm mode="admin" customer={customer} permissionCodes={effectivePermissionCodes} returnTo={returnTo} initialSection={initialSection} />
      </div>
    </main>
  );
}
