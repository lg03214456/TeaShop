import { createClient } from "@/lib/supabase/server";
import type { SampleInventoryInput } from "@/features/inventory/schema";
import type { SampleInventoryItem } from "@/features/inventory/types";

type SampleInventoryRow = Record<string, unknown>;
type SupabaseInventoryError = { code?: string; message?: string };

const inventoryColumns = "*";

function isMissingInventoryTable(error: SupabaseInventoryError) {
  return error.code === "PGRST205" || error.code === "42P01" || error.message?.includes("sample_inventory");
}

function missingInventoryTableMessage() {
  return "尚未建立樣品庫存資料表，請先在 Supabase 執行 supabase/migrations/005_sample_inventory.sql。";
}

function mapSampleInventoryItem(row: SampleInventoryRow): SampleInventoryItem {
  return {
    id: row.id as string,
    sampleName: row.sample_name as string,
    category: row.category as string,
    quantity: row.quantity as number,
    unit: row.unit as string,
    storageLocation: row.storage_location as string | null,
    note: row.note as string | null,
    createdAt: row.created_at as string,
    createdBy: row.created_by as string | null,
    updatedAt: row.updated_at as string,
    updatedBy: row.updated_by as string | null,
    version: row.version as number,
  };
}

function toSampleInventoryPayload(input: SampleInventoryInput) {
  return {
    sample_name: input.sampleName,
    category: input.category,
    quantity: input.quantity,
    unit: input.unit,
    storage_location: input.storageLocation,
    note: input.note,
  };
}

export async function findSampleInventory(): Promise<SampleInventoryItem[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("sample_inventory")
    .select(inventoryColumns)
    .eq("is_deleted", false)
    .order("category", { ascending: true })
    .order("sample_name", { ascending: true });

  if (error) {
    if (isMissingInventoryTable(error)) return [];
    throw error;
  }
  return (data ?? []).map((row) => mapSampleInventoryItem(row));
}

export async function insertSampleInventoryItem(input: SampleInventoryInput, userId: string): Promise<SampleInventoryItem> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("sample_inventory")
    .insert({ ...toSampleInventoryPayload(input), created_by: userId, updated_by: userId })
    .select(inventoryColumns)
    .single();

  if (error) {
    if (isMissingInventoryTable(error)) throw new Error(missingInventoryTableMessage());
    throw error;
  }
  return mapSampleInventoryItem(data);
}

export async function updateSampleInventoryItem(input: SampleInventoryInput, userId: string): Promise<SampleInventoryItem> {
  if (!input.id || !input.version) throw new Error("缺少樣品庫存版本資訊，請重新整理後再試。");

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("sample_inventory")
    .update({ ...toSampleInventoryPayload(input), updated_by: userId, version: input.version + 1 })
    .eq("id", input.id)
    .eq("version", input.version)
    .eq("is_deleted", false)
    .select(inventoryColumns)
    .maybeSingle();

  if (error) {
    if (isMissingInventoryTable(error)) throw new Error(missingInventoryTableMessage());
    throw error;
  }
  if (!data) throw new Error("樣品庫存已被其他人更新，請重新整理後再試。");
  return mapSampleInventoryItem(data);
}

export async function softDeleteSampleInventoryItem(id: string, userId: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("sample_inventory")
    .update({ is_deleted: true, updated_by: userId })
    .eq("id", id)
    .eq("is_deleted", false);

  if (error) {
    if (isMissingInventoryTable(error)) throw new Error(missingInventoryTableMessage());
    throw error;
  }
}
