import { requirePermission } from "@/features/auth/service";
import type { AuthContext } from "@/features/auth/types";
import { findCustomerById, findCustomers, hasCustomerRelations, insertCustomer, softDeleteCustomer, updateCustomer } from "@/features/records/repository";
import { getRecordEditCapabilities, recordEditGroupLabels, type RecordEditGroup } from "@/features/records/permissions";
import type { CustomerInput } from "@/features/records/schema";
import type { CustomerRecord } from "@/features/records/types";

export async function listCustomers() {
  await requirePermission("records.view");
  return findCustomers();
}

export async function listCustomersForAuth(auth: AuthContext) {
  if (!auth.permissions.includes("records.view")) throw new Error("FORBIDDEN");
  return findCustomers();
}

export async function getCustomer(id: string) {
  await requirePermission("records.view");
  return findCustomerById(id);
}

export async function getCustomerForAuth(auth: AuthContext, id: string) {
  if (!auth.permissions.includes("records.view")) throw new Error("FORBIDDEN");
  return findCustomerById(id);
}

export async function saveCustomer(input: CustomerInput) {
  if (!input.id) {
    const auth = await requirePermission("records.create");
    return insertCustomer(input, auth.userId);
  }

  const auth = await requirePermission("records.edit");
  const current = await findCustomerById(input.id);
  if (!current) throw new Error("找不到要更新的廠家資料。");

  const capabilities = getRecordEditCapabilities(auth.permissions);
  const blockedGroups = getBlockedChangedGroups(input, current).filter((group) => !capabilities[group]);

  if (blockedGroups.length) {
    throw new Error(`目前帳號沒有權限修改：${blockedGroups.map((group) => recordEditGroupLabels[group]).join("、")}`);
  }

  return updateCustomer(input, auth.userId);
}

export async function deleteCustomer(id: string) {
  const auth = await requirePermission("records.delete");
  const hasRelations = await hasCustomerRelations(id);
  if (hasRelations) {
    throw new Error("此廠家已有送樣紀錄、報價單或任務，為避免單據失去對應廠家，請先處理相關單據後再刪除。");
  }
  await softDeleteCustomer(id, auth.userId);
}

const editableFieldsByGroup = {
  basic: [
    "name", "region", "contactName", "phone", "sampleRequests", "notes", "address", "email",
    "website", "customerType", "customerSource", "assignedSales", "completionStatus",
  ],
  progress: ["developmentStatus", "customerGrade", "nextFollowUpDate"],
  business: [
    "teaSuppliers", "teaProducts", "monthlyUsage", "hasOem", "oemFactoryName", "hasDelivery",
    "deliveryVehicleCount", "isChain", "branchCount", "chainRegions", "operationMode",
  ],
  strategy: ["customerPainPoints", "longTermStrategy"],
} as const satisfies Record<RecordEditGroup, readonly (keyof CustomerInput & keyof CustomerRecord)[]>;

function normalizeComparable(value: unknown) {
  if (value === undefined || value === null || value === "") return null;
  if (Array.isArray(value)) return [...value].sort();
  return value;
}

function hasChanged(input: CustomerInput, current: CustomerRecord, field: keyof CustomerInput & keyof CustomerRecord) {
  return JSON.stringify(normalizeComparable(input[field])) !== JSON.stringify(normalizeComparable(current[field]));
}

function getBlockedChangedGroups(input: CustomerInput, current: CustomerRecord): RecordEditGroup[] {
  return (Object.keys(editableFieldsByGroup) as RecordEditGroup[]).filter((group) =>
    editableFieldsByGroup[group].some((field) => hasChanged(input, current, field)),
  );
}
