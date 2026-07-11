import { redirect } from "next/navigation";
import { PrototypeSwitcher } from "@/components/records/prototype-switcher";
import { getCurrentAuthContext, getManagedRolesAndPermissions } from "@/features/auth/service";
import { listSampleInventory } from "@/features/inventory/service";
import { listQuotations } from "@/features/quotes/service";
import { listCustomers } from "@/features/records/service";
import { listSampleRecords } from "@/features/samples/service";
import { listActiveSystemOptionsForApp } from "@/features/settings/service";
import { listCustomerTasks } from "@/features/tasks/service";

export default async function Home({ searchParams }: { searchParams: Promise<{ mode?: string; previewRole?: string }> }) {
  const auth = await getCurrentAuthContext();
  if (!auth) redirect("/login");
  if (!auth.permissions.includes("records.view")) redirect("/unauthorized");
  const { mode, previewRole } = await searchParams;
  const rolePreviewOptions = auth.roles.some((role) => role.code === "super_admin")
    ? (await getManagedRolesAndPermissions()).roles.map((role) => ({
      code: role.code,
      name: role.name,
      permissionCodes: role.permissionCodes,
    }))
    : [];
  const initialPreviewRole = rolePreviewOptions.find((role) => role.code === previewRole)?.code;

  const [customers, inventoryItems, sampleRecords, quotations, customerTasks, systemOptions] = await Promise.all([
    listCustomers(),
    auth.permissions.includes("inventory.view") ? listSampleInventory() : Promise.resolve([]),
    auth.permissions.includes("samples.view") ? listSampleRecords() : Promise.resolve([]),
    auth.permissions.includes("quotes.view") ? listQuotations() : Promise.resolve([]),
    auth.permissions.includes("tasks.view") ? listCustomerTasks() : Promise.resolve([]),
    listActiveSystemOptionsForApp(),
  ]);

  return <PrototypeSwitcher auth={auth} customers={customers} inventoryItems={inventoryItems} sampleRecords={sampleRecords} quotations={quotations} customerTasks={customerTasks} systemOptions={systemOptions} rolePreviewOptions={rolePreviewOptions} initialPreviewRole={initialPreviewRole} initialMode={mode === "admin" ? "admin" : "quick"} />;
}
