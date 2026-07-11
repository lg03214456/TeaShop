import { systemOptionGroups, type SystemOption, type SystemOptionGroup } from "@/features/settings/types";
import type { SystemOptionInput } from "@/features/settings/schema";
import { createClient } from "@/lib/supabase/server";

type SystemOptionRow = Record<string, unknown>;
type SupabaseSystemOptionError = { code?: string; message?: string };

const systemOptionColumns = "id, option_group, code, label, color, sort_order, is_active, is_system, created_at, created_by, updated_at, updated_by";

const validGroups = new Set<string>(systemOptionGroups.map((group) => group.code));

function isMissingSystemOptionsTable(error: SupabaseSystemOptionError) {
  return error.code === "PGRST205" || error.code === "42P01" || error.message?.includes("system_options");
}

function missingSystemOptionsTableMessage() {
  return "尚未建立系統選項資料表，請先在 Supabase 執行 supabase/migrations/011_system_options_standalone.sql。";
}

function mapSystemOption(row: SystemOptionRow): SystemOption {
  const optionGroup = row.option_group as string;

  return {
    id: row.id as string,
    optionGroup: (validGroups.has(optionGroup) ? optionGroup : "customer_type") as SystemOptionGroup,
    code: row.code as string,
    label: row.label as string,
    color: (row.color as string | null) ?? null,
    sortOrder: row.sort_order as number,
    isActive: row.is_active as boolean,
    isSystem: row.is_system as boolean,
    createdAt: row.created_at as string,
    createdBy: (row.created_by as string | null) ?? null,
    updatedAt: row.updated_at as string,
    updatedBy: (row.updated_by as string | null) ?? null,
  };
}

function toSystemOptionPayload(input: SystemOptionInput, userId: string) {
  return {
    option_group: input.optionGroup,
    code: input.code,
    label: input.label,
    color: input.color,
    sort_order: input.sortOrder,
    is_active: input.isActive,
    updated_by: userId,
  };
}

export async function findSystemOptions(): Promise<SystemOption[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("system_options")
    .select(systemOptionColumns)
    .order("option_group", { ascending: true })
    .order("sort_order", { ascending: true })
    .order("label", { ascending: true });

  if (error) {
    if (isMissingSystemOptionsTable(error)) return [];
    throw error;
  }

  return (data ?? []).map((row) => mapSystemOption(row));
}

export async function findActiveSystemOptions(): Promise<SystemOption[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("system_options")
    .select(systemOptionColumns)
    .eq("is_active", true)
    .order("option_group", { ascending: true })
    .order("sort_order", { ascending: true })
    .order("label", { ascending: true });

  if (error) {
    if (isMissingSystemOptionsTable(error)) return [];
    throw error;
  }

  return (data ?? []).map((row) => mapSystemOption(row));
}

export async function insertSystemOption(input: SystemOptionInput, userId: string): Promise<SystemOption> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("system_options")
    .insert({ ...toSystemOptionPayload(input, userId), created_by: userId })
    .select(systemOptionColumns)
    .single();

  if (error) {
    if (isMissingSystemOptionsTable(error)) throw new Error(missingSystemOptionsTableMessage());
    throw error;
  }

  return mapSystemOption(data);
}

export async function updateSystemOption(input: SystemOptionInput, userId: string): Promise<SystemOption> {
  if (!input.id) throw new Error("缺少系統選項 ID，無法更新。");

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("system_options")
    .update(toSystemOptionPayload(input, userId))
    .eq("id", input.id)
    .select(systemOptionColumns)
    .single();

  if (error) {
    if (isMissingSystemOptionsTable(error)) throw new Error(missingSystemOptionsTableMessage());
    throw error;
  }

  return mapSystemOption(data);
}

export async function updateSystemOptionActiveState(id: string, isActive: boolean, userId: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("system_options")
    .update({ is_active: isActive, updated_by: userId })
    .eq("id", id);

  if (error) {
    if (isMissingSystemOptionsTable(error)) throw new Error(missingSystemOptionsTableMessage());
    throw error;
  }
}
