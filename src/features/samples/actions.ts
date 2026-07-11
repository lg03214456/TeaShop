"use server";

import { revalidatePath } from "next/cache";
import { sampleRecordInputSchema } from "@/features/samples/schema";
import { saveSampleRecord } from "@/features/samples/service";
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
