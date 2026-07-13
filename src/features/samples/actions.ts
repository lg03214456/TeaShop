"use server";

import { revalidatePath } from "next/cache";
import { sampleRecordInputSchema } from "@/features/samples/schema";
import { deleteSampleRecord, saveSampleRecord } from "@/features/samples/service";
import type { SampleRecord } from "@/features/samples/types";

export type SampleRecordActionResult =
  | { ok: true; record: SampleRecord }
  | { ok: false; message: string; fieldErrors?: Record<string, string[]> };

export async function saveSampleRecordAction(input: unknown): Promise<SampleRecordActionResult> {
  const parsed = sampleRecordInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "請確認樣品紀錄欄位。",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  try {
    const record = await saveSampleRecord(parsed.data);
    revalidatePath("/");
    return { ok: true, record };
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : "儲存樣品紀錄失敗。" };
  }
}

export async function deleteSampleRecordAction(id: string): Promise<{ ok: true; message: string } | { ok: false; message: string }> {
  try {
    await deleteSampleRecord(id);
    revalidatePath("/");
    return { ok: true, message: "送樣紀錄已刪除。" };
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : "刪除送樣紀錄失敗。" };
  }
}
