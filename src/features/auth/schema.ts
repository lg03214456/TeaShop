import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().email("請輸入有效的 Email"),
  password: z.string().min(6, "密碼至少需要 6 個字元"),
});

export type LoginInput = z.infer<typeof loginSchema>;

export const roleCodeSchema = z.enum([
  "super_admin",
  "admin",
  "project_manager",
  "sales",
  "assistant",
  "owner",
]);

export const permissionCodeSchema = z.enum([
  "dashboard.view",
  "records.view",
  "records.create",
  "records.edit",
  "records.edit.basic",
  "records.edit.progress",
  "records.edit.business",
  "records.edit.strategy",
  "records.delete",
  "samples.view",
  "samples.manage",
  "inventory.view",
  "inventory.manage",
  "quotes.view",
  "quotes.manage",
  "tasks.view",
  "tasks.manage",
  "attachments.upload",
  "attachments.delete",
  "exports.execute",
  "settings.view",
  "settings.manage",
  "users.manage",
  "roles.manage",
]);

export const updateUserRoleSchema = z.object({
  userId: z.string().uuid(),
  roleCode: roleCodeSchema,
});

export const createManagedUserSchema = z.object({
  displayName: z.string().trim().min(2, "名稱至少需要 2 個字元").max(50, "名稱不可超過 50 個字元"),
  email: z.string().trim().email("請輸入有效的 Email"),
  password: z.string().min(8, "暫時密碼至少需要 8 個字元").max(72, "密碼不可超過 72 個字元"),
  roleCode: roleCodeSchema,
});

export type CreateManagedUserInput = z.infer<typeof createManagedUserSchema>;

export const updateRolePermissionsSchema = z.object({
  roleCode: roleCodeSchema.exclude(["super_admin"]),
  permissionCodes: z.array(permissionCodeSchema),
});
