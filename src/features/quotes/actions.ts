"use server";

import { revalidatePath } from "next/cache";
import { quotationInputSchema } from "@/features/quotes/schema";
import { saveQuotation } from "@/features/quotes/service";
import type { Quotation } from "@/features/quotes/types";

export type QuotationActionResult =
  | { ok: true; quotation: Quotation }
  | { ok: false; message: string; fieldErrors?: Record<string, string[]> };

export async function saveQuotationAction(input: unknown): Promise<QuotationActionResult> {
  const parsed = quotationInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "請確認報價單欄位。",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  try {
    const quotation = await saveQuotation(parsed.data);
    revalidatePath("/");
    return { ok: true, quotation };
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : "儲存報價單失敗。" };
  }
}
