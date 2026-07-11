"use server";

import { revalidatePath } from "next/cache";
import { deleteSampleInventoryItem, saveSampleInventoryItem } from "@/features/inventory/service";
import { sampleInventoryInputSchema } from "@/features/inventory/schema";
import type { SampleInventoryItem } from "@/features/inventory/types";

export type SampleInventoryActionResult =
  | { ok: true; item: SampleInventoryItem }
  | { ok: false; message: string; fieldErrors?: Record<string, string[]> };

export async function saveSampleInventoryItemAction(input: unknown): Promise<SampleInventoryActionResult> {
  const parsed = sampleInventoryInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "請確認樣品庫存欄位。",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  try {
    const item = await saveSampleInventoryItem(parsed.data);
    revalidatePath("/");
    return { ok: true, item };
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : "儲存樣品庫存失敗。" };
  }
}

export async function deleteSampleInventoryItemAction(id: string): Promise<{ ok: true } | { ok: false; message: string }> {
  try {
    await deleteSampleInventoryItem(id);
    revalidatePath("/");
    return { ok: true };
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : "刪除樣品庫存失敗。" };
  }
}
