import { z } from "zod";
import { sampleRecordStatuses } from "@/features/samples/types";

const optionalText = (maximum = 1000) => z.preprocess(
  (value) => typeof value === "string" && value.trim() === "" ? undefined : value,
  z.string().trim().max(maximum, `內容不可超過 ${maximum} 字`).optional(),
);

const optionalDate = z.preprocess(
  (value) => typeof value === "string" && value.trim() === "" ? undefined : value,
  z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "日期格式不正確").optional(),
);

export const sampleRecordInputSchema = z.object({
  id: z.string().uuid().optional(),
  version: z.coerce.number().int().positive().optional(),
  customerId: z.string().uuid("請選擇對應廠商"),
  sampleItems: z.array(z.object({
    sampleInventoryId: z.string().uuid("樣品來源不正確"),
    sampleName: z.string().trim().min(1, "樣品名稱不可空白"),
    category: z.string().trim().min(1, "樣品類別不可空白"),
    quantity: z.coerce.number().int("送樣數量必須是整數").positive("送樣數量必須大於 0"),
    unit: z.string().trim().min(1, "樣品單位不可空白"),
  })).min(1, "請至少選擇一項樣品需求"),
  sentAt: optionalDate,
  sentByName: z.string().trim().min(1, "請填寫送樣人").max(80, "送樣人不可超過 80 字"),
  status: z.enum(sampleRecordStatuses),
  customerFeedback: optionalText(2000),
  nextFollowUpDate: optionalDate,
  note: optionalText(1000),
});

export type SampleRecordInput = z.infer<typeof sampleRecordInputSchema>;
