"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { customerInputSchema } from "@/features/records/schema";
import { deleteCustomer, saveCustomer } from "@/features/records/service";

export type CustomerFormState = {
  status: "idle" | "error";
  message: string;
  fieldErrors?: Record<string, string[]>;
};

export type QuickCustomerResult =
  | { ok: true; customer: Awaited<ReturnType<typeof saveCustomer>> }
  | { ok: false; message: string };

const fieldLabels: Record<string, string> = {
  name: "店名／廠商名稱",
  region: "區域",
  contactName: "聯絡人",
  phone: "電話",
  sampleRequests: "樣品需求",
  email: "Email",
  developmentStatus: "開發狀態",
  customerGrade: "客戶等級",
  completionStatus: "資料完整度",
  deliveryVehicleCount: "配送車數",
  oemFactoryName: "代工廠名稱",
  branchCount: "連鎖家數",
  chainRegions: "連鎖分布區域",
  operationMode: "連鎖經營型態",
};

function buildValidationMessage(fieldErrors: Record<string, string[]>, fallback = "請確認欄位是否填寫完整。") {
  const labels = Object.keys(fieldErrors)
    .filter((key) => fieldErrors[key]?.length)
    .map((key) => fieldLabels[key] ?? key);

  if (!labels.length) return fallback;
  return `請補齊或修正：${labels.join("、")}`;
}

function safeInternalPath(value: FormDataEntryValue | null) {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//")) return null;

  try {
    const url = new URL(value, "https://record-system.local");
    if (url.origin !== "https://record-system.local") return null;
    url.searchParams.set("saved", "1");
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return null;
  }
}

function formDataToCustomerInput(formData: FormData) {
  const hasOem = formData.getAll("hasOem").at(-1) === "true";
  const hasDelivery = formData.getAll("hasDelivery").at(-1) === "true";
  const isChain = formData.getAll("isChain").at(-1) === "true";

  return {
    id: formData.get("id") || undefined,
    version: formData.get("version") || undefined,
    name: formData.get("name"),
    region: formData.get("region"),
    contactName: formData.get("contactName"),
    phone: formData.get("phone"),
    sampleRequests: formData.getAll("sampleRequests"),
    notes: formData.get("notes"),
    address: formData.get("address"),
    email: formData.get("email"),
    website: formData.get("website"),
    customerType: formData.get("customerType"),
    customerSource: formData.get("customerSource"),
    assignedSales: formData.get("assignedSales"),
    developmentStatus: formData.get("developmentStatus"),
    customerGrade: formData.get("customerGrade"),
    nextFollowUpDate: formData.get("nextFollowUpDate"),
    completionStatus: formData.get("completionStatus"),
    teaSuppliers: formData.getAll("teaSuppliers"),
    teaProducts: formData.getAll("teaProducts"),
    monthlyUsage: formData.get("monthlyUsage"),
    hasOem,
    oemFactoryName: hasOem ? formData.get("oemFactoryName") : undefined,
    hasDelivery,
    deliveryVehicleCount: hasDelivery ? formData.get("deliveryVehicleCount") : undefined,
    isChain,
    branchCount: isChain ? formData.get("branchCount") : undefined,
    chainRegions: isChain ? formData.get("chainRegions") : undefined,
    operationMode: isChain ? formData.get("operationMode") : undefined,
    customerPainPoints: formData.get("customerPainPoints"),
    longTermStrategy: formData.get("longTermStrategy"),
  };
}

export async function createQuickCustomerAction(input: unknown): Promise<QuickCustomerResult> {
  const parsed = customerInputSchema.safeParse(input);
  if (!parsed.success) {
    const flattened = parsed.error.flatten();
    return {
      ok: false,
      message: buildValidationMessage(flattened.fieldErrors as Record<string, string[]>, parsed.error.issues[0]?.message),
    };
  }

  try {
    const customer = await saveCustomer(parsed.data);
    revalidatePath("/");
    return { ok: true, customer };
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : "廠家資料建立失敗，請稍後再試。" };
  }
}

export async function deleteCustomerAction(id: string): Promise<{ ok: true; message: string } | { ok: false; message: string }> {
  try {
    await deleteCustomer(id);
    revalidatePath("/");
    return { ok: true, message: "廠家已刪除。" };
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : "刪除廠家失敗。" };
  }
}

export async function saveCustomerAction(
  _previousState: CustomerFormState,
  formData: FormData,
): Promise<CustomerFormState> {
  const parsed = customerInputSchema.safeParse(formDataToCustomerInput(formData));

  if (!parsed.success) {
    const flattened = parsed.error.flatten();
    const fieldErrors = flattened.fieldErrors as Record<string, string[]>;
    return {
      status: "error",
      message: flattened.formErrors[0] ?? buildValidationMessage(fieldErrors),
      fieldErrors,
    };
  }

  let customerId: string;
  try {
    const customer = await saveCustomer(parsed.data);
    customerId = customer.id;
  } catch (error) {
    return {
      status: "error",
      message: error instanceof Error ? error.message : "廠家資料儲存失敗，請稍後再試。",
    };
  }

  revalidatePath("/");
  revalidatePath(`/customers/${customerId}`);
  redirect(safeInternalPath(formData.get("returnTo")) ?? `/customers/${customerId}?saved=1`);
}
