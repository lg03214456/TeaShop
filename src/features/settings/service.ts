import { getCurrentAuthContext } from "@/features/auth/service";
import { findActiveSystemOptions, findSystemOptions, insertSystemOption, updateSystemOption, updateSystemOptionActiveState } from "@/features/settings/repository";
import type { SystemOptionInput } from "@/features/settings/schema";

function hasSettingsViewPermission(auth: Awaited<ReturnType<typeof getCurrentAuthContext>>) {
  return Boolean(
    auth &&
    (auth.roles.some((role) => role.code === "super_admin") ||
      auth.permissions.includes("settings.view") ||
      auth.permissions.includes("settings.manage")),
  );
}

function hasSettingsManagePermission(auth: Awaited<ReturnType<typeof getCurrentAuthContext>>) {
  return Boolean(
    auth &&
    (auth.roles.some((role) => role.code === "super_admin") || auth.permissions.includes("settings.manage")),
  );
}

export async function getSettingsAccess() {
  const auth = await getCurrentAuthContext();
  return {
    auth,
    canView: hasSettingsViewPermission(auth),
    canManage: hasSettingsManagePermission(auth),
  };
}

export async function listSystemOptions() {
  const access = await getSettingsAccess();
  if (!access.canView) throw new Error("FORBIDDEN");
  return findSystemOptions();
}

export async function listActiveSystemOptionsForApp() {
  return findActiveSystemOptions();
}

export async function saveSystemOption(input: SystemOptionInput) {
  const access = await getSettingsAccess();
  if (!access.auth || !access.canManage) throw new Error("FORBIDDEN");
  return input.id ? updateSystemOption(input, access.auth.userId) : insertSystemOption(input, access.auth.userId);
}

export async function changeSystemOptionActiveState(id: string, isActive: boolean) {
  const access = await getSettingsAccess();
  if (!access.auth || !access.canManage) throw new Error("FORBIDDEN");
  await updateSystemOptionActiveState(id, isActive, access.auth.userId);
}
