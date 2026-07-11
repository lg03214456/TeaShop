import { z } from "zod";

const optionalText = z
  .string()
  .trim()
  .optional()
  .transform((value) => value || null);

export const sampleInventoryInputSchema = z.object({
  id: z.string().uuid().optional(),
  version: z.coerce.number().int().positive().optional(),
  sampleName: z.string().trim().min(1, "請輸入樣品名稱"),
  category: z.string().trim().min(1, "請選擇樣品類別"),
  quantity: z.coerce.number().int("庫存必須是整數").min(0, "庫存不可小於 0"),
  unit: z.string().trim().min(1, "請輸入單位"),
  storageLocation: optionalText,
  note: optionalText,
});

export type SampleInventoryInput = z.infer<typeof sampleInventoryInputSchema>;
