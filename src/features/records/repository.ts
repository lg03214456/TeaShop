import { createClient } from "@/lib/supabase/server";
import type { CustomerInput } from "@/features/records/schema";
import type { CustomerRecord } from "@/features/records/types";

type CustomerRow = Record<string, unknown>;
type ProfileNameMap = Map<string, string>;

function mapCustomer(row: CustomerRow, profileNames: ProfileNameMap = new Map()): CustomerRecord {
  const createdBy = row.created_by as string;
  const updatedBy = row.updated_by as string | null;

  return {
    id: row.id as string,
    recordNo: row.record_no as string,
    name: row.name as string,
    region: row.region as string,
    contactName: row.contact_name as string,
    phone: row.phone as string,
    sampleRequests: (row.sample_requests as string[]) ?? [],
    primaryPhotoPath: row.primary_photo_path as string | null,
    notes: row.notes as string | null,
    address: row.address as string | null,
    email: row.email as string | null,
    website: row.website as string | null,
    customerType: row.customer_type as string | null,
    customerSource: row.customer_source as string | null,
    assignedSales: row.assigned_sales as string | null,
    developmentStatus: row.development_status as CustomerRecord["developmentStatus"],
    customerGrade: row.customer_grade as CustomerRecord["customerGrade"],
    nextFollowUpDate: row.next_follow_up_date as string | null,
    completionStatus: row.completion_status as CustomerRecord["completionStatus"],
    teaSuppliers: (row.tea_suppliers as string[]) ?? [],
    teaProducts: (row.tea_products as string[]) ?? [],
    monthlyUsage: row.monthly_usage as string | null,
    hasOem: row.has_oem as boolean,
    oemFactoryName: row.oem_factory_name as string | null,
    hasDelivery: row.has_delivery as boolean,
    deliveryVehicleCount: row.delivery_vehicle_count as number | null,
    isChain: row.is_chain as boolean,
    branchCount: row.branch_count as number | null,
    chainRegions: row.chain_regions as string | null,
    operationMode: row.operation_mode as CustomerRecord["operationMode"],
    customerPainPoints: row.customer_pain_points as string | null,
    longTermStrategy: row.long_term_strategy as string | null,
    createdAt: row.created_at as string,
    createdBy,
    createdByName: profileNames.get(createdBy) ?? null,
    updatedAt: row.updated_at as string,
    updatedBy,
    updatedByName: updatedBy ? profileNames.get(updatedBy) ?? null : null,
    version: row.version as number,
  };
}

const customerColumns = "*";

async function findProfileNamesByIds(ids: Array<string | null | undefined>): Promise<ProfileNameMap> {
  const uniqueIds = [...new Set(ids.filter((id): id is string => Boolean(id)))];
  if (!uniqueIds.length) return new Map();

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("user_profiles")
    .select("id, display_name")
    .in("id", uniqueIds);

  if (error) throw error;

  return new Map(
    (data ?? []).map((profile) => [
      profile.id as string,
      ((profile.display_name as string | null) || profile.id) as string,
    ]),
  );
}

async function mapCustomersWithProfileNames(rows: CustomerRow[]): Promise<CustomerRecord[]> {
  const profileNames = await findProfileNamesByIds(rows.flatMap((row) => [row.created_by as string, row.updated_by as string | null]));
  return rows.map((row) => mapCustomer(row, profileNames));
}

async function mapCustomerWithProfileName(row: CustomerRow): Promise<CustomerRecord> {
  const profileNames = await findProfileNamesByIds([row.created_by as string, row.updated_by as string | null]);
  return mapCustomer(row, profileNames);
}

function toCustomerPayload(input: CustomerInput) {
  return {
    name: input.name,
    region: input.region,
    contact_name: input.contactName,
    phone: input.phone,
    sample_requests: input.sampleRequests,
    notes: input.notes ?? null,
    address: input.address ?? null,
    email: input.email ?? null,
    website: input.website ?? null,
    customer_type: input.customerType ?? null,
    customer_source: input.customerSource ?? null,
    assigned_sales: input.assignedSales ?? null,
    development_status: input.developmentStatus,
    customer_grade: input.customerGrade,
    next_follow_up_date: input.nextFollowUpDate ?? null,
    completion_status: input.completionStatus,
    tea_suppliers: input.teaSuppliers,
    tea_products: input.teaProducts,
    monthly_usage: input.monthlyUsage ?? null,
    has_oem: input.hasOem,
    oem_factory_name: input.hasOem ? input.oemFactoryName ?? null : null,
    has_delivery: input.hasDelivery,
    delivery_vehicle_count: input.hasDelivery ? input.deliveryVehicleCount ?? null : null,
    is_chain: input.isChain,
    branch_count: input.isChain ? input.branchCount ?? null : null,
    chain_regions: input.isChain ? input.chainRegions ?? null : null,
    operation_mode: input.isChain ? input.operationMode ?? null : null,
    customer_pain_points: input.customerPainPoints ?? null,
    long_term_strategy: input.longTermStrategy ?? null,
  };
}

export async function findCustomers(): Promise<CustomerRecord[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("customers")
    .select(customerColumns)
    .eq("is_deleted", false)
    .order("updated_at", { ascending: false });
  if (error) throw error;
  return mapCustomersWithProfileNames((data ?? []) as CustomerRow[]);
}

export async function findCustomerById(id: string): Promise<CustomerRecord | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("customers")
    .select(customerColumns)
    .eq("id", id)
    .eq("is_deleted", false)
    .maybeSingle();
  if (error) throw error;
  return data ? mapCustomerWithProfileName(data) : null;
}

export async function insertCustomer(input: CustomerInput, userId: string): Promise<CustomerRecord> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("customers")
    .insert({ ...toCustomerPayload(input), created_by: userId, updated_by: userId })
    .select(customerColumns)
    .single();
  if (error) throw error;
  return mapCustomerWithProfileName(data);
}

export async function updateCustomer(input: CustomerInput, userId: string): Promise<CustomerRecord> {
  if (!input.id || !input.version) throw new Error("缺少廠家版本資訊。");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("customers")
    .update({ ...toCustomerPayload(input), updated_by: userId, version: input.version + 1 })
    .eq("id", input.id)
    .eq("version", input.version)
    .select(customerColumns)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new Error("資料已被其他使用者更新，請重新整理後再試。");
  return mapCustomerWithProfileName(data);
}
async function tableHasActiveRows(table: string, column: string, value: string) {
  const supabase = await createClient();
  const { count, error } = await supabase
    .from(table)
    .select("id", { count: "exact", head: true })
    .eq(column, value)
    .eq("is_deleted", false);

  if (error) {
    if (error.code === "PGRST205" || error.code === "42P01") return false;
    throw error;
  }

  return Boolean(count && count > 0);
}

export async function hasCustomerRelations(customerId: string) {
  const [hasSamples, hasQuotations, hasTasks] = await Promise.all([
    tableHasActiveRows("sample_records", "customer_id", customerId),
    tableHasActiveRows("quotations", "customer_id", customerId),
    tableHasActiveRows("customer_tasks", "customer_id", customerId),
  ]);

  return hasSamples || hasQuotations || hasTasks;
}

export async function softDeleteCustomer(id: string, userId: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("customers")
    .update({ is_deleted: true, updated_by: userId })
    .eq("id", id)
    .eq("is_deleted", false);

  if (error) throw error;
}
