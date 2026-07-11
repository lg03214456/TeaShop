import { z } from "zod";

const optionalText = (maximum = 1000) => z.preprocess(
  (value) => typeof value === "string" && value.trim() === "" ? undefined : value,
  z.string().trim().max(maximum, `最多 ${maximum} 個字`).optional(),
);

const optionalDate = z.preprocess(
  (value) => typeof value === "string" && value.trim() === "" ? undefined : value,
  z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "日期格式需為 YYYY-MM-DD").optional(),
);

export const customerTaskInputSchema = z.object({
  id: z.string().uuid().optional(),
  version: z.coerce.number().int().positive().optional(),
  customerId: z.string().uuid("請選擇對應廠商"),
  taskType: z.string().trim().min(1, "請選擇任務類型").max(80, "任務類型最多 80 個字"),
  title: optionalText(120),
  startDate: optionalDate,
  dueDate: optionalDate,
  status: z.string().trim().min(1, "請選擇任務狀態").max(80, "任務狀態最多 80 個字"),
  note: optionalText(1000),
}).superRefine((input, context) => {
  if (input.startDate && input.dueDate && input.dueDate < input.startDate) {
    context.addIssue({
      code: "custom",
      path: ["dueDate"],
      message: "截止日期不可早於執行日期",
    });
  }
});

export type CustomerTaskInput = z.infer<typeof customerTaskInputSchema>;
