import { z } from "zod";
import { developmentStatuses } from "@/features/records/types";

const requiredText = (label: string, maximum = 120) => z.preprocess(
  (value) => typeof value === "string" ? value : "",
  z.string().trim().min(1, `請填寫${label}`).max(maximum, `${label}不可超過 ${maximum} 字`),
);

const optionalText = (maximum = 500) => z.preprocess(
  (value) => typeof value === "string" && value.trim() === "" ? undefined : value,
  z.string().trim().max(maximum, `內容不可超過 ${maximum} 字`).optional(),
);

const optionalInteger = z.preprocess(
  (value) => {
    if (value === "" || value === null || value === undefined) return undefined;
    return Number(value);
  },
  z.number({ error: "請輸入有效數字" }).int("請輸入整數").nonnegative("數字不可小於 0").optional(),
);

const baseCustomerInputSchema = z.object({
  id: z.string().uuid().optional(),
  version: z.coerce.number().int().positive().optional(),
  name: requiredText("店名／廠商名稱", 120),
  region: requiredText("區域", 60),
  contactName: requiredText("聯絡人", 80),
  phone: requiredText("電話", 40),
  sampleRequests: z.array(z.string().trim().min(1, "樣品名稱不可空白")).min(1, "請至少選擇一項樣品需求"),
  notes: optionalText(2000),
  address: optionalText(300),
  email: z.preprocess(
    (value) => typeof value === "string" && value.trim() === "" ? undefined : value,
    z.string().trim().email("Email 格式不正確").optional(),
  ),
  website: optionalText(500),
  customerType: optionalText(80),
  customerSource: optionalText(80),
  assignedSales: optionalText(80),
  developmentStatus: z.enum(developmentStatuses).default(developmentStatuses[0]),
  customerGrade: z.enum(["A", "B", "C"]).default("C"),
  nextFollowUpDate: optionalText(10),
  completionStatus: z.enum(["待補資料", "資料完整"]).default("待補資料"),
  teaSuppliers: z.array(z.string().trim().min(1)).default([]),
  teaProducts: z.array(z.string().trim().min(1)).default([]),
  monthlyUsage: optionalText(120),
  hasOem: z.boolean().default(false),
  oemFactoryName: optionalText(120),
  hasDelivery: z.boolean().default(false),
  deliveryVehicleCount: optionalInteger,
  isChain: z.boolean().default(false),
  branchCount: optionalInteger,
  chainRegions: optionalText(300),
  operationMode: z.preprocess(
    (value) => typeof value === "string" && value.trim() === "" ? undefined : value,
    z.enum(["直營", "加盟", "合作", "混合"]).optional(),
  ),
  customerPainPoints: optionalText(3000),
  longTermStrategy: optionalText(3000),
});

export const customerInputSchema = z.preprocess((rawInput) => {
  if (!rawInput || typeof rawInput !== "object") return rawInput;
  const input = { ...(rawInput as Record<string, unknown>) };

  if (input.hasOem !== true) {
    input.oemFactoryName = undefined;
  }
  if (input.hasDelivery !== true) {
    input.deliveryVehicleCount = undefined;
  }
  if (input.isChain !== true) {
    input.branchCount = undefined;
    input.chainRegions = undefined;
    input.operationMode = undefined;
  }

  return input;
}, baseCustomerInputSchema).superRefine((input, context) => {
  if (input.hasOem && !input.oemFactoryName) {
    context.addIssue({
      code: "custom",
      path: ["oemFactoryName"],
      message: "選擇 OEM 為 YES 時，請填寫代工廠名稱",
    });
  }

  if (input.hasDelivery && input.deliveryVehicleCount === undefined) {
    context.addIssue({
      code: "custom",
      path: ["deliveryVehicleCount"],
      message: "選擇配送為 YES 時，請填寫約幾台車",
    });
  }

  if (input.isChain) {
    if (input.branchCount === undefined) {
      context.addIssue({
        code: "custom",
        path: ["branchCount"],
        message: "選擇連鎖為 YES 時，請填寫家數",
      });
    }
    if (!input.chainRegions) {
      context.addIssue({
        code: "custom",
        path: ["chainRegions"],
        message: "選擇連鎖為 YES 時，請填寫分布區域",
      });
    }
    if (!input.operationMode) {
      context.addIssue({
        code: "custom",
        path: ["operationMode"],
        message: "選擇連鎖為 YES 時，請選擇經營型態",
      });
    }
  }
});

export type CustomerInput = z.infer<typeof customerInputSchema>;
