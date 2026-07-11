import { z } from "zod";
import { systemOptionGroups } from "@/features/settings/types";

const optionGroupCodes = systemOptionGroups.map((group) => group.code) as [
  (typeof systemOptionGroups)[number]["code"],
  ...(typeof systemOptionGroups)[number]["code"][],
];

const optionalText = z
  .string()
  .trim()
  .optional()
  .transform((value) => value || null);

export const systemOptionInputSchema = z.object({
  id: z.string().uuid().optional(),
  optionGroup: z.enum(optionGroupCodes),
  code: z
    .string()
    .trim()
    .min(1, "請輸入選項代碼")
    .max(80, "選項代碼最多 80 個字")
    .regex(/^[a-z][a-z0-9_]*$/, "代碼請使用英文小寫、數字、底線，且需以英文開頭"),
  label: z.string().trim().min(1, "請輸入顯示名稱").max(80, "顯示名稱最多 80 個字"),
  color: optionalText,
  sortOrder: z.coerce.number().int("排序需為整數").min(0, "排序不可小於 0").default(0),
  isActive: z.boolean().default(true),
});

export type SystemOptionInput = z.infer<typeof systemOptionInputSchema>;
