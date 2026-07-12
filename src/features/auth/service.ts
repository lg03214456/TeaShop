import { createManagedAuthUser, findCurrentAuthUser, findProfileAndRoles, listManagedRolesAndPermissions, listManagedUsers, replaceRolePermissionSet, replaceUserRole } from "@/features/auth/repository";
import type { CreateManagedUserInput } from "@/features/auth/schema";
import type { AuthContext, ManagedUser, PermissionCode, RoleCode } from "@/features/auth/types";

const rolePriority: RoleCode[] = ["super_admin", "admin", "project_manager", "sales", "assistant", "owner"];

export async function getCurrentAuthContext(): Promise<AuthContext | null> {
  const user = await findCurrentAuthUser();
  if (!user) return null;

  const { profile, roles, permissionCodes } = await findProfileAndRoles(user.id);
  const primaryRole = rolePriority.find((code) => roles.some((role) => role.code === code));
  if (!profile.is_active || !primaryRole) return null;

  return {
    userId: user.id,
    displayName: profile.display_name || user.email?.split("@")[0] || "使用者",
    email: user.email || "",
    isActive: profile.is_active,
    roles,
    primaryRole,
    permissions: permissionCodes,
  };
}

export async function requireSuperAdmin(): Promise<AuthContext> {
  const auth = await getCurrentAuthContext();
  if (!auth || !auth.roles.some((role) => role.code === "super_admin")) {
    throw new Error("FORBIDDEN");
  }
  return auth;
}

export async function requirePermission(permission: PermissionCode): Promise<AuthContext> {
  const auth = await getCurrentAuthContext();
  if (!auth || !auth.permissions.includes(permission)) {
    throw new Error("FORBIDDEN");
  }
  return auth;
}

export async function getManagedUsers(): Promise<ManagedUser[]> {
  await requireSuperAdmin();
  return listManagedUsers();
}

export async function changeUserRole(targetUserId: string, roleCode: RoleCode) {
  const auth = await requireSuperAdmin();
  if (targetUserId === auth.userId) {
    throw new Error("不能在此頁修改自己的 Super Admin 角色，避免失去管理權限。");
  }
  await replaceUserRole(targetUserId, roleCode);
}

export async function createManagedAccount(input: CreateManagedUserInput) {
  await requireSuperAdmin();
  return createManagedAuthUser(input);
}

export async function getManagedRolesAndPermissions() {
  await requireSuperAdmin();
  return listManagedRolesAndPermissions();
}

export async function getManagedRolesAndPermissionsForAuth(auth: AuthContext) {
  if (!auth.roles.some((role) => role.code === "super_admin")) {
    throw new Error("FORBIDDEN");
  }
  return listManagedRolesAndPermissions();
}

export async function changeRolePermissions(
  roleCode: Exclude<RoleCode, "super_admin">,
  permissionCodes: PermissionCode[],
) {
  await requireSuperAdmin();
  const protectedCodes: PermissionCode[] = ["users.manage", "roles.manage"];
  const normalized = new Set(permissionCodes.filter((code) => !protectedCodes.includes(code)));

  const prerequisites: Partial<Record<PermissionCode, PermissionCode>> = {
    "records.create": "records.view",
    "records.edit": "records.view",
    "records.edit.basic": "records.edit",
    "records.edit.progress": "records.edit",
    "records.edit.business": "records.edit",
    "records.edit.strategy": "records.edit",
    "records.delete": "records.view",
    "samples.manage": "samples.view",
    "inventory.manage": "inventory.view",
    "quotes.manage": "quotes.view",
    "tasks.manage": "tasks.view",
    "settings.manage": "settings.view",
  };
  for (const code of normalized) {
    const prerequisite = prerequisites[code];
    if (prerequisite) {
      normalized.add(prerequisite);
      const nestedPrerequisite = prerequisites[prerequisite];
      if (nestedPrerequisite) normalized.add(nestedPrerequisite);
    }
  }

  await replaceRolePermissionSet(roleCode, [...normalized]);
}
