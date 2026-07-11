"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AuthenticatedUserMenu } from "@/components/auth/authenticated-user-menu";
import { QuickEntryPrototype } from "@/components/records/quick-entry-prototype";
import { RecordsPrototype } from "@/components/records/records-prototype";
import { AccessControlProvider } from "@/features/auth/access-control";
import type { AuthContext, RoleCode, RolePreviewOption } from "@/features/auth/types";
import type { SampleInventoryItem } from "@/features/inventory/types";
import type { Quotation } from "@/features/quotes/types";
import type { CustomerRecord } from "@/features/records/types";
import type { SampleRecord } from "@/features/samples/types";
import type { SystemOption } from "@/features/settings/types";
import type { CustomerTask } from "@/features/tasks/types";

type Mode = "quick" | "admin";

export function PrototypeSwitcher({
  auth,
  customers,
  inventoryItems: initialInventoryItems,
  sampleRecords: initialSampleRecords,
  quotations: initialQuotations,
  customerTasks: initialCustomerTasks,
  systemOptions,
  rolePreviewOptions = [],
  initialPreviewRole,
  initialMode = "quick",
}: {
  auth: AuthContext;
  customers: CustomerRecord[];
  inventoryItems: SampleInventoryItem[];
  sampleRecords: SampleRecord[];
  quotations: Quotation[];
  customerTasks: CustomerTask[];
  systemOptions: SystemOption[];
  rolePreviewOptions?: RolePreviewOption[];
  initialPreviewRole?: RoleCode;
  initialMode?: Mode;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>(initialMode);
  const [previewRole, setPreviewRole] = useState<RoleCode | "">(initialPreviewRole ?? "");
  const [customerRecords, setCustomerRecords] = useState(customers);
  const [inventoryItems, setInventoryItems] = useState(initialInventoryItems);
  const [sampleRecords, setSampleRecords] = useState(initialSampleRecords);
  const [quotations, setQuotations] = useState(initialQuotations);
  const [customerTasks, setCustomerTasks] = useState(initialCustomerTasks);
  const preview = rolePreviewOptions.find((role) => role.code === previewRole);
  const effectiveRole = preview?.code ?? auth.primaryRole;
  const effectivePermissions = preview?.permissionCodes ?? auth.permissions;
  const updatePreviewRole = (value: RoleCode | "") => {
    setPreviewRole(value);
    const params = new URLSearchParams(window.location.search);
    params.set("mode", mode);
    if (value) params.set("previewRole", value);
    else params.delete("previewRole");
    const query = params.toString();
    router.replace(query ? `/?${query}` : "/");
  };
  const switchMode = (nextMode: Mode) => {
    setMode(nextMode);
    const params = new URLSearchParams(window.location.search);
    params.set("mode", nextMode);
    if (previewRole) params.set("previewRole", previewRole);
    const query = params.toString();
    router.replace(query ? `/?${query}` : "/");
  };

  return (
    <AccessControlProvider initialRole={effectiveRole} permissionCodes={effectivePermissions}>
      <AuthenticatedUserMenu displayName={auth.displayName} email={auth.email} role={auth.primaryRole} />
      <div className={`tea-consultant-theme ${mode === "quick" ? "min-h-screen bg-[#e9e1d2] py-0 sm:py-6" : "min-h-screen"}`}>
        <div className="fixed left-1/2 top-3 z-[70] flex -translate-x-1/2 rounded-full border border-[#cbb88b] bg-[#fffdf8]/95 p-1 shadow-lg backdrop-blur">
          <button type="button" onClick={() => switchMode("quick")} className={`rounded-full px-4 py-2 text-xs font-semibold transition ${mode === "quick" ? "bg-[#285b39] text-white" : "text-[#756c5b]"}`}>快速建檔</button>
          <button type="button" onClick={() => switchMode("admin")} className={`rounded-full px-4 py-2 text-xs font-semibold transition ${mode === "admin" ? "bg-[#285b39] text-white" : "text-[#756c5b]"}`}>管理後台</button>
        </div>
        {rolePreviewOptions.length > 0 && (
          <div className="fixed left-3 top-3 z-[75] rounded-2xl border border-[#cbb88b] bg-[#fffdf8]/95 p-3 shadow-lg backdrop-blur">
            <label className="block text-[11px] font-black tracking-wide text-[#8a6518]">
              Super Admin 角色測試
              <select
                value={previewRole}
                onChange={(event) => updatePreviewRole(event.target.value as RoleCode | "")}
                className="mt-1 block w-44 rounded-xl border border-[#cbb88b] bg-white px-3 py-2 text-xs font-bold text-[#285b39] outline-none"
              >
                <option value="">使用本人權限</option>
                {rolePreviewOptions.map((role) => <option key={role.code} value={role.code}>{role.name}</option>)}
              </select>
            </label>
          </div>
        )}
        {mode === "quick" ? (
          <div className="mx-auto min-h-[100dvh] max-w-[480px] overflow-hidden bg-[#fffdf8] shadow-2xl sm:rounded-[2rem]"><QuickEntryPrototype initialCustomers={customerRecords} inventoryItems={inventoryItems} onCustomerCreated={(customer) => setCustomerRecords((current) => [customer, ...current.filter((item) => item.id !== customer.id)])} previewRole={preview?.code} /></div>
        ) : <RecordsPrototype customerRecords={customerRecords} inventoryItems={inventoryItems} sampleRecords={sampleRecords} quotations={quotations} customerTasks={customerTasks} systemOptions={systemOptions} onInventoryItemsChange={setInventoryItems} onSampleRecordsChange={setSampleRecords} onQuotationsChange={setQuotations} onTasksChange={setCustomerTasks} previewRole={preview?.code} />}
      </div>
    </AccessControlProvider>
  );
}
