"use server";

import { revalidatePath } from "next/cache";
import { customerTaskInputSchema } from "@/features/tasks/schema";
import { deleteCustomerTask, saveCustomerTask } from "@/features/tasks/service";
import type { CustomerTask } from "@/features/tasks/types";

export type CustomerTaskActionResult =
  | { ok: true; task: CustomerTask; message: string }
  | { ok: false; message: string; fieldErrors?: Record<string, string[]> };

export async function saveCustomerTaskAction(input: unknown): Promise<CustomerTaskActionResult> {
  const parsed = customerTaskInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "請確認任務資料是否完整。",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  try {
    const task = await saveCustomerTask(parsed.data);
    revalidatePath("/");
    return { ok: true, task, message: "任務已儲存。" };
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : "任務儲存失敗，請稍後再試。" };
  }
}

export async function deleteCustomerTaskAction(id: string): Promise<{ ok: true; message: string } | { ok: false; message: string }> {
  try {
    await deleteCustomerTask(id);
    revalidatePath("/");
    return { ok: true, message: "任務已刪除。" };
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : "任務刪除失敗，請稍後再試。" };
  }
}
