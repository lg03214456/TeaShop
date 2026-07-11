"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { PermissionCode, RoleCode } from "@/features/auth/types";

export type UserRole = RoleCode;

export type Permissions = {
  viewRecords: boolean;
  createRecords: boolean;
  editRecords: boolean;
  deleteRecords: boolean;
  viewSamples: boolean;
  updateSamples: boolean;
  viewInventory: boolean;
  manageInventory: boolean;
  viewQuotes: boolean;
  updateQuotes: boolean;
  viewTasks: boolean;
  manageTasks: boolean;
  uploadAttachments: boolean;
  deleteAttachments: boolean;
  viewDashboard: boolean;
  exportData: boolean;
  manageUsers: boolean;
  manageRoles: boolean;
  readOnly: boolean;
};

export const roleLabels: Record<UserRole, string> = {
  super_admin: "Super Admin",
  admin: "管理者",
  project_manager: "專案經理",
  sales: "業務",
  assistant: "助理",
  owner: "主管／老闆",
};

function buildPermissions(codes: PermissionCode[]): Permissions {
  const granted = new Set(codes);
  const can = (code: PermissionCode) => granted.has(code);
  const mutableCodes: PermissionCode[] = [
    "records.create", "records.edit", "records.edit.basic", "records.edit.progress",
    "records.edit.business", "records.edit.strategy", "records.delete", "samples.manage",
    "inventory.manage", "quotes.manage", "tasks.manage", "settings.manage",
    "attachments.upload", "attachments.delete", "users.manage", "roles.manage",
  ];

  return {
    viewRecords: can("records.view"),
    createRecords: can("records.create"),
    editRecords: can("records.edit"),
    deleteRecords: can("records.delete"),
    viewSamples: can("samples.view"),
    updateSamples: can("samples.manage"),
    viewInventory: can("inventory.view"),
    manageInventory: can("inventory.manage"),
    viewQuotes: can("quotes.view"),
    updateQuotes: can("quotes.manage"),
    viewTasks: can("tasks.view"),
    manageTasks: can("tasks.manage"),
    uploadAttachments: can("attachments.upload"),
    deleteAttachments: can("attachments.delete"),
    viewDashboard: can("dashboard.view"),
    exportData: can("exports.execute"),
    manageUsers: can("users.manage"),
    manageRoles: can("roles.manage"),
    readOnly: !mutableCodes.some((code) => can(code)),
  };
}

type AccessControlValue = { role: UserRole; permissions: Permissions };
const AccessControlContext = createContext<AccessControlValue | null>(null);

export function AccessControlProvider({ initialRole, permissionCodes, children }: { initialRole: UserRole; permissionCodes: PermissionCode[]; children: ReactNode }) {
  return <AccessControlContext.Provider value={{ role: initialRole, permissions: buildPermissions(permissionCodes) }}>{children}</AccessControlContext.Provider>;
}

export function useAccessControl() {
  const value = useContext(AccessControlContext);
  if (!value) throw new Error("useAccessControl must be used within AccessControlProvider");
  return value;
}
