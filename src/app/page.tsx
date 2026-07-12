import { redirect } from "next/navigation";
import { PrototypeSwitcher } from "@/components/records/prototype-switcher";
import { getCurrentAuthContext, getManagedRolesAndPermissionsForAuth } from "@/features/auth/service";
import { listSampleInventoryForAuth } from "@/features/inventory/service";
import { listQuotationsForAuth } from "@/features/quotes/service";
import { listCustomersForAuth } from "@/features/records/service";
import { listSampleRecordsForAuth } from "@/features/samples/service";
import { listActiveSystemOptionsForApp } from "@/features/settings/service";
import { listCustomerTasksForAuth } from "@/features/tasks/service";

export default async function Home({ searchParams }: { searchParams: Promise<{ mode?: string; previewRole?: string; customerId?: string }> }) {
  const auth = await getCurrentAuthContext();
  if (!auth) redirect("/login");
  if (!auth.permissions.includes("records.view")) redirect("/unauthorized");
  const { mode, previewRole, customerId } = await searchParams;
  const rolePreviewOptions = auth.roles.some((role) => role.code === "super_admin")
    ? (await getManagedRolesAndPermissionsForAuth(auth)).roles.map((role) => ({
      code: role.code,
      name: role.name,
      permissionCodes: role.permissionCodes,
    }))
    : [];
  const initialPreviewRole = rolePreviewOptions.find((role) => role.code === previewRole)?.code;

  const [customers, inventoryItems, sampleRecords, quotations, customerTasks, systemOptions] = await Promise.all([
    listCustomersForAuth(auth),
    auth.permissions.includes("inventory.view") ? listSampleInventoryForAuth(auth) : Promise.resolve([]),
    auth.permissions.includes("samples.view") ? listSampleRecordsForAuth(auth) : Promise.resolve([]),
    auth.permissions.includes("quotes.view") ? listQuotationsForAuth(auth) : Promise.resolve([]),
    auth.permissions.includes("tasks.view") ? listCustomerTasksForAuth(auth) : Promise.resolve([]),
    listActiveSystemOptionsForApp(),
  ]);

  return <PrototypeSwitcher auth={auth} customers={customers} inventoryItems={inventoryItems} sampleRecords={sampleRecords} quotations={quotations} customerTasks={customerTasks} systemOptions={systemOptions} rolePreviewOptions={rolePreviewOptions} initialPreviewRole={initialPreviewRole} initialMode={mode === "admin" ? "admin" : "quick"} initialCustomerId={customerId} />;
}
