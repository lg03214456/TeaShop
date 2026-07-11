import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { AuthRole, ManagedRole, ManagedUser, PermissionCode, PermissionDefinition, RoleCode } from "@/features/auth/types";

type ProfileRow = {
  display_name: string | null;
  is_active: boolean;
};

type RoleJoin = {
  id: string;
  code: RoleCode;
  name: string;
};

type PermissionJoin = { code: PermissionCode };

export async function findCurrentAuthUser() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  return data.user;
}

export async function findProfileAndRoles(userId: string) {
  const supabase = await createClient();
  const [profileResult, membershipResult] = await Promise.all([
    supabase
      .from("user_profiles")
      .select("display_name, is_active")
      .eq("id", userId)
      .single(),
    supabase
      .from("user_roles")
      .select("roles!inner(id, code, name)")
      .eq("user_id", userId),
  ]);

  if (profileResult.error) throw profileResult.error;
  if (membershipResult.error) throw membershipResult.error;

  const profile = profileResult.data as ProfileRow;
  const joinedRoles = (membershipResult.data ?? []).flatMap((membership) => {
    const joined = membership.roles as unknown as RoleJoin | RoleJoin[];
    return Array.isArray(joined) ? joined : [joined];
  });
  const roles = joinedRoles.map(({ code, name }) => ({ code, name })) satisfies AuthRole[];

  let permissionCodes: PermissionCode[] = [];
  if (joinedRoles.length) {
    const { data, error } = await supabase
      .from("role_permissions")
      .select("permissions!inner(code)")
      .in("role_id", joinedRoles.map((role) => role.id));
    if (error) throw error;

    permissionCodes = [...new Set((data ?? []).flatMap((row) => {
      const joined = row.permissions as unknown as PermissionJoin | PermissionJoin[];
      return (Array.isArray(joined) ? joined : [joined]).map((permission) => permission.code);
    }))];
  }

  return { profile, roles, permissionCodes };
}

export async function listManagedUsers(): Promise<ManagedUser[]> {
  const admin = createAdminClient();
  const [authResult, profileResult, membershipResult] = await Promise.all([
    admin.auth.admin.listUsers({ page: 1, perPage: 1000 }),
    admin.from("user_profiles").select("id, display_name, is_active"),
    admin.from("user_roles").select("user_id, roles!inner(code)"),
  ]);

  if (authResult.error) throw authResult.error;
  if (profileResult.error) throw profileResult.error;
  if (membershipResult.error) throw membershipResult.error;

  const profiles = new Map(
    (profileResult.data ?? []).map((profile) => [profile.id, profile]),
  );
  const memberships = new Map<string, RoleCode>();
  for (const membership of membershipResult.data ?? []) {
    const joined = membership.roles as unknown as { code: RoleCode } | { code: RoleCode }[];
    const role = Array.isArray(joined) ? joined[0] : joined;
    if (role) memberships.set(membership.user_id, role.code);
  }

  return authResult.data.users.map((user) => {
    const profile = profiles.get(user.id);
    return {
      id: user.id,
      email: user.email ?? "",
      displayName: profile?.display_name || user.email?.split("@")[0] || "未命名使用者",
      isActive: profile?.is_active ?? true,
      roleCode: memberships.get(user.id) ?? null,
      createdAt: user.created_at,
      lastSignInAt: user.last_sign_in_at ?? null,
    };
  });
}

export async function replaceUserRole(userId: string, roleCode: RoleCode) {
  const admin = createAdminClient();
  const { data: role, error: roleError } = await admin
    .from("roles")
    .select("id")
    .eq("code", roleCode)
    .single();

  if (roleError) throw roleError;

  const { error: insertError } = await admin
    .from("user_roles")
    .upsert({ user_id: userId, role_id: role.id });
  if (insertError) throw insertError;

  const { error: deleteError } = await admin
    .from("user_roles")
    .delete()
    .eq("user_id", userId)
    .neq("role_id", role.id);
  if (deleteError) throw deleteError;
}

export async function createManagedAuthUser(input: {
  displayName: string;
  email: string;
  password: string;
  roleCode: RoleCode;
}) {
  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.createUser({
    email: input.email,
    password: input.password,
    email_confirm: true,
    user_metadata: { display_name: input.displayName },
  });

  if (error) throw error;

  try {
    await replaceUserRole(data.user.id, input.roleCode);
    const { error: profileError } = await admin
      .from("user_profiles")
      .update({ display_name: input.displayName, is_active: true })
      .eq("id", data.user.id);
    if (profileError) throw profileError;
    return data.user;
  } catch (setupError) {
    await admin.auth.admin.deleteUser(data.user.id);
    throw setupError;
  }
}

export async function listManagedRolesAndPermissions(): Promise<{
  roles: ManagedRole[];
  permissions: PermissionDefinition[];
}> {
  const admin = createAdminClient();
  const [rolesResult, permissionsResult, mappingsResult] = await Promise.all([
    admin.from("roles").select("id, code, name, description, is_default").order("created_at"),
    admin.from("permissions").select("id, code, name, category, description, sort_order").order("sort_order"),
    admin.from("role_permissions").select("role_id, permissions!inner(code)"),
  ]);

  if (rolesResult.error) throw rolesResult.error;
  if (permissionsResult.error) throw permissionsResult.error;
  if (mappingsResult.error) throw mappingsResult.error;

  const mapping = new Map<string, PermissionCode[]>();
  for (const row of mappingsResult.data ?? []) {
    const joined = row.permissions as unknown as PermissionJoin | PermissionJoin[];
    const codes = (Array.isArray(joined) ? joined : [joined]).map((permission) => permission.code);
    mapping.set(row.role_id, [...(mapping.get(row.role_id) ?? []), ...codes]);
  }

  return {
    roles: (rolesResult.data ?? []).map((role) => ({
      id: role.id,
      code: role.code as RoleCode,
      name: role.name,
      description: role.description,
      isDefault: role.is_default,
      permissionCodes: mapping.get(role.id) ?? [],
    })),
    permissions: (permissionsResult.data ?? []).map((permission) => ({
      id: permission.id,
      code: permission.code as PermissionCode,
      name: permission.name,
      category: permission.category,
      description: permission.description,
      sortOrder: permission.sort_order,
    })),
  };
}

export async function replaceRolePermissionSet(roleCode: Exclude<RoleCode, "super_admin">, permissionCodes: PermissionCode[]) {
  const supabase = await createClient();
  const { error } = await supabase.rpc("replace_role_permissions", {
    target_role_code: roleCode,
    new_permission_codes: permissionCodes,
  });
  if (error) throw error;
}
