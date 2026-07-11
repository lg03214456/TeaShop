"use server";

import { revalidatePath } from "next/cache";
import { systemOptionInputSchema } from "@/features/settings/schema";
import { changeSystemOptionActiveState, saveSystemOption } from "@/features/settings/service";
import type { SystemOption } from "@/features/settings/types";

export type SystemOptionActionResult =
  | { ok: true; option: SystemOption; message: string }
  | { ok: false; message: string; fieldErrors?: Record<string, string[]> };

export async function saveSystemOptionAction(input: unknown): Promise<SystemOptionActionResult> {
  const parsed = systemOptionInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "請確認系統選項資料是否完整。",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  try {
    const option = await saveSystemOption(parsed.data);
    revalidatePath("/admin/settings");
    revalidatePath("/");
    return { ok: true, option, message: "系統選項已儲存。" };
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : "系統選項儲存失敗，請稍後再試。" };
  }
}

export async function toggleSystemOptionAction(id: string, isActive: boolean): Promise<{ ok: true; message: string } | { ok: false; message: string }> {
  try {
    await changeSystemOptionActiveState(id, isActive);
    revalidatePath("/admin/settings");
    revalidatePath("/");
    return { ok: true, message: isActive ? "系統選項已啟用。" : "系統選項已停用。" };
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : "系統選項狀態更新失敗，請稍後再試。" };
  }
}
