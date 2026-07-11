"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { createManagedUserSchema, updateRolePermissionsSchema, updateUserRoleSchema } from "@/features/auth/schema";
import { changeRolePermissions, changeUserRole, createManagedAccount } from "@/features/auth/service";

export type RoleUpdateState = {
  status: "idle" | "success" | "error";
  message: string;
};

export type AccountCreateState = RoleUpdateState;
export type PermissionUpdateState = RoleUpdateState;

export async function signOutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export async function updateUserRoleAction(
  _previousState: RoleUpdateState,
  formData: FormData,
): Promise<RoleUpdateState> {
  const parsed = updateUserRoleSchema.safeParse({
    userId: formData.get("userId"),
    roleCode: formData.get("roleCode"),
  });

  if (!parsed.success) {
    return { status: "error", message: "角色資料格式不正確。" };
  }

  try {
    await changeUserRole(parsed.data.userId, parsed.data.roleCode);
    revalidatePath("/admin/users");
    return { status: "success", message: "角色已更新，可使用該帳號重新登入測試。" };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof Error ? error.message : "角色更新失敗。",
    };
  }
}

export async function createManagedUserAction(
  _previousState: AccountCreateState,
  formData: FormData,
): Promise<AccountCreateState> {
  const parsed = createManagedUserSchema.safeParse({
    displayName: formData.get("displayName"),
    email: formData.get("email"),
    password: formData.get("password"),
    roleCode: formData.get("roleCode"),
  });

  if (!parsed.success) {
    return { status: "error", message: parsed.error.issues[0]?.message ?? "請確認帳號資料。" };
  }

  try {
    await createManagedAccount(parsed.data);
    revalidatePath("/admin/users");
    return { status: "success", message: `已建立 ${parsed.data.email}，可立即使用暫時密碼登入。` };
  } catch (error) {
    const message = error instanceof Error ? error.message : "帳號建立失敗。";
    return {
      status: "error",
      message: message.toLowerCase().includes("already") ? "此 Email 已經存在。" : message,
    };
  }
}

export async function updateRolePermissionsAction(
  _previousState: PermissionUpdateState,
  formData: FormData,
): Promise<PermissionUpdateState> {
  const parsed = updateRolePermissionsSchema.safeParse({
    roleCode: formData.get("roleCode"),
    permissionCodes: formData.getAll("permissionCodes"),
  });

  if (!parsed.success) {
    return { status: "error", message: "權限資料格式不正確。" };
  }

  try {
    await changeRolePermissions(parsed.data.roleCode, parsed.data.permissionCodes);
    revalidatePath("/admin/roles");
    revalidatePath("/");
    return { status: "success", message: "角色權限已更新，使用者重新整理後生效。" };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof Error ? error.message : "角色權限更新失敗。",
    };
  }
}
