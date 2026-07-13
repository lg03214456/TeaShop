import { createClient } from "@/lib/supabase/server";
import type { SampleRecordInput } from "@/features/samples/schema";
import type { SampleRecord, SampleRecordItem } from "@/features/samples/types";

type SampleRecordRow = Record<string, unknown>;
type SupabaseSampleError = { code?: string; message?: string };

const sampleRecordColumns = "*";

function isMissingSampleRecordsTable(error: SupabaseSampleError) {
  return error.code === "PGRST205" || error.code === "42P01" || error.message?.includes("sample_records");
}

function missingSampleRecordsTableMessage() {
  return "尚未建立樣品管理資料表，請先在 Supabase 執行 supabase/migrations/008_sample_records_standalone.sql。";
}

function mapSampleRecord(row: SampleRecordRow): SampleRecord {
  const sampleRequests = (row.sample_requests as string[]) ?? [];
  const sampleItems = Array.isArray(row.sample_items)
    ? row.sample_items as SampleRecordItem[]
    : sampleRequests.map((sampleName) => ({
      sampleInventoryId: null,
      sampleName,
      category: null,
      quantity: 1,
      unit: null,
    }));

  return {
    id: row.id as string,
    customerId: row.customer_id as string,
    sampleRequests,
    sampleItems,
    sentAt: row.sent_at as string | null,
    sentBy: row.sent_by as string | null,
    sentByName: row.sent_by_name as string | null,
    status: row.status as SampleRecord["status"],
    customerFeedback: row.customer_feedback as string | null,
    nextFollowUpDate: row.next_follow_up_date as string | null,
    note: row.note as string | null,
    createdAt: row.created_at as string,
    createdBy: row.created_by as string | null,
    updatedAt: row.updated_at as string,
    updatedBy: row.updated_by as string | null,
    version: row.version as number,
  };
}

function toSampleRecordPayload(input: SampleRecordInput) {
  return {
    customer_id: input.customerId,
    sample_requests: input.sampleItems.map((item) => item.sampleName),
    sample_items: input.sampleItems,
    sent_at: input.sentAt ?? null,
    sent_by_name: input.sentByName,
    status: input.status,
    customer_feedback: input.customerFeedback ?? null,
    next_follow_up_date: input.nextFollowUpDate ?? null,
    note: input.note ?? null,
  };
}

export async function findSampleRecords(): Promise<SampleRecord[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("sample_records")
    .select(sampleRecordColumns)
    .eq("is_deleted", false)
    .order("created_at", { ascending: false });

  if (error) {
    if (isMissingSampleRecordsTable(error)) return [];
    throw error;
  }

  return (data ?? []).map((row) => mapSampleRecord(row));
}

export async function insertSampleRecord(input: SampleRecordInput, userId: string): Promise<SampleRecord> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("sample_records")
    .insert({ ...toSampleRecordPayload(input), sent_by: userId, created_by: userId, updated_by: userId })
    .select(sampleRecordColumns)
    .single();

  if (error) {
    if (isMissingSampleRecordsTable(error)) throw new Error(missingSampleRecordsTableMessage());
    throw error;
  }

  return mapSampleRecord(data);
}

export async function updateSampleRecord(input: SampleRecordInput, userId: string): Promise<SampleRecord> {
  if (!input.id || !input.version) throw new Error("缺少樣品紀錄版本資訊，請重新整理後再試。");

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("sample_records")
    .update({ ...toSampleRecordPayload(input), updated_by: userId, version: input.version + 1 })
    .eq("id", input.id)
    .eq("version", input.version)
    .eq("is_deleted", false)
    .select(sampleRecordColumns)
    .maybeSingle();

  if (error) {
    if (isMissingSampleRecordsTable(error)) throw new Error(missingSampleRecordsTableMessage());
    throw error;
  }
  if (!data) throw new Error("樣品紀錄已被其他人更新，請重新整理後再試。");

  return mapSampleRecord(data);
}

export async function softDeleteSampleRecord(id: string, userId: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("sample_records")
    .update({ is_deleted: true, updated_by: userId })
    .eq("id", id)
    .eq("is_deleted", false);

  if (error) {
    if (isMissingSampleRecordsTable(error)) throw new Error(missingSampleRecordsTableMessage());
    throw error;
  }
}

export async function hasSampleRecordReferencingInventory(sampleInventoryId: string): Promise<boolean> {
  const records = await findSampleRecords();
  return records.some((record) =>
    record.sampleItems.some((item) => item.sampleInventoryId === sampleInventoryId),
  );
}
