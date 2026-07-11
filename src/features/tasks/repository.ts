import { createClient } from "@/lib/supabase/server";
import type { CustomerTaskInput } from "@/features/tasks/schema";
import type { CustomerTask } from "@/features/tasks/types";

type CustomerTaskRow = Record<string, unknown>;
type SupabaseTaskError = { code?: string; message?: string };

function isMissingTaskTable(error: SupabaseTaskError) {
  return error.code === "PGRST205" || error.code === "42P01" || error.message?.includes("customer_tasks");
}

function missingTaskTableMessage() {
  return "尚未建立任務管理資料表，請先在 Supabase 執行 supabase/migrations/012_options_and_tasks.sql。";
}

function mapCustomerTask(row: CustomerTaskRow): CustomerTask {
  return {
    id: row.id as string,
    customerId: row.customer_id as string,
    taskType: row.task_type as string,
    title: row.title as string,
    startDate: row.start_date as string | null,
    dueDate: row.due_date as string | null,
    status: row.status as string,
    assignedTo: row.assigned_to as string | null,
    note: row.note as string | null,
    createdAt: row.created_at as string,
    createdBy: row.created_by as string | null,
    updatedAt: row.updated_at as string,
    updatedBy: row.updated_by as string | null,
    version: row.version as number,
  };
}

function toCustomerTaskPayload(input: CustomerTaskInput, userId: string) {
  return {
    customer_id: input.customerId,
    task_type: input.taskType,
    title: input.title || input.taskType,
    start_date: input.startDate ?? null,
    due_date: input.dueDate ?? null,
    status: input.status,
    note: input.note ?? null,
    updated_by: userId,
  };
}

export async function findCustomerTasks(): Promise<CustomerTask[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("customer_tasks")
    .select("*")
    .eq("is_deleted", false)
    .order("due_date", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: false });

  if (error) {
    if (isMissingTaskTable(error)) return [];
    throw error;
  }

  return (data ?? []).map(mapCustomerTask);
}

export async function insertCustomerTask(input: CustomerTaskInput, userId: string): Promise<CustomerTask> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("customer_tasks")
    .insert({ ...toCustomerTaskPayload(input, userId), created_by: userId })
    .select("*")
    .single();

  if (error) {
    if (isMissingTaskTable(error)) throw new Error(missingTaskTableMessage());
    throw error;
  }

  return mapCustomerTask(data);
}

export async function updateCustomerTask(input: CustomerTaskInput, userId: string): Promise<CustomerTask> {
  if (!input.id || !input.version) throw new Error("缺少任務版本資料，請重新整理後再試。");

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("customer_tasks")
    .update({ ...toCustomerTaskPayload(input, userId), version: input.version + 1 })
    .eq("id", input.id)
    .eq("version", input.version)
    .eq("is_deleted", false)
    .select("*")
    .maybeSingle();

  if (error) {
    if (isMissingTaskTable(error)) throw new Error(missingTaskTableMessage());
    throw error;
  }
  if (!data) throw new Error("任務資料已被其他人更新，請重新整理後再試。");

  return mapCustomerTask(data);
}

export async function softDeleteCustomerTask(id: string, userId: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("customer_tasks")
    .update({ is_deleted: true, updated_by: userId })
    .eq("id", id)
    .eq("is_deleted", false);

  if (error) {
    if (isMissingTaskTable(error)) throw new Error(missingTaskTableMessage());
    throw error;
  }
}
