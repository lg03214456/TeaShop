import { z } from "zod";
import { quotationStatuses } from "@/features/quotes/types";

const optionalText = (maximum = 1000) => z.preprocess(
  (value) => typeof value === "string" && value.trim() === "" ? undefined : value,
  z.string().trim().max(maximum, `內容不可超過 ${maximum} 字`).optional(),
);

const optionalDate = z.preprocess(
  (value) => typeof value === "string" && value.trim() === "" ? undefined : value,
  z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "日期格式不正確").optional(),
);

export const quotationItemInputSchema = z.object({
  id: z.string().uuid().optional(),
  productImagePath: optionalText(500),
  productName: z.string().trim().min(1, "請填寫商品名稱").max(120, "商品名稱不可超過 120 字"),
  specification: optionalText(160),
  unit: z.string().trim().min(1, "請填寫單位").max(40, "單位不可超過 40 字"),
  quantity: z.coerce.number().positive("數量必須大於 0"),
  unitPrice: z.coerce.number().min(0, "單價不可小於 0"),
  sortOrder: z.coerce.number().int().nonnegative().default(0),
  note: optionalText(500),
});

export const quotationInputSchema = z.object({
  id: z.string().uuid().optional(),
  version: z.coerce.number().int().positive().optional(),
  customerId: z.string().uuid("請選擇對應廠商"),
  quoteDate: optionalDate,
  status: z.enum(quotationStatuses),
  quotationAttachmentPath: optionalText(500),
  note: optionalText(1000),
  items: z.array(quotationItemInputSchema).min(1, "請至少新增一個報價品項"),
});

export type QuotationInput = z.infer<typeof quotationInputSchema>;
