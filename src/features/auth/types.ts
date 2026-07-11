export type RoleCode =
  | "super_admin"
  | "admin"
  | "project_manager"
  | "sales"
  | "assistant"
  | "owner";

export type PermissionCode =
  | "dashboard.view"
  | "records.view"
  | "records.create"
  | "records.edit"
  | "records.edit.basic"
  | "records.edit.progress"
  | "records.edit.business"
  | "records.edit.strategy"
  | "records.delete"
  | "samples.view"
  | "samples.manage"
  | "inventory.view"
  | "inventory.manage"
  | "quotes.view"
  | "quotes.manage"
  | "tasks.view"
  | "tasks.manage"
  | "attachments.upload"
  | "attachments.delete"
  | "exports.execute"
  | "settings.view"
  | "settings.manage"
  | "users.manage"
  | "roles.manage";

export type AuthRole = {
  code: RoleCode;
  name: string;
};

export type AuthContext = {
  userId: string;
  displayName: string;
  email: string;
  isActive: boolean;
  roles: AuthRole[];
  primaryRole: RoleCode;
  permissions: PermissionCode[];
};

export type RolePreviewOption = {
  code: RoleCode;
  name: string;
  permissionCodes: PermissionCode[];
};

export type ManagedUser = {
  id: string;
  email: string;
  displayName: string;
  isActive: boolean;
  roleCode: RoleCode | null;
  createdAt: string;
  lastSignInAt: string | null;
};

export type PermissionDefinition = {
  id: string;
  code: PermissionCode;
  name: string;
  category: string;
  description: string | null;
  sortOrder: number;
};

export type ManagedRole = {
  id: string;
  code: RoleCode;
  name: string;
  description: string | null;
  isDefault: boolean;
  permissionCodes: PermissionCode[];
};
