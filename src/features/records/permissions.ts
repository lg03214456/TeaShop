import type { PermissionCode } from "@/features/auth/types";

export type RecordEditGroup = "basic" | "progress" | "business" | "strategy";

export type RecordEditCapabilities = Record<RecordEditGroup, boolean>;

export const recordEditPermissionCodes = [
  "records.edit.basic",
  "records.edit.progress",
  "records.edit.business",
  "records.edit.strategy",
] as const satisfies readonly PermissionCode[];

const groupPermissionCode: Record<RecordEditGroup, PermissionCode> = {
  basic: "records.edit.basic",
  progress: "records.edit.progress",
  business: "records.edit.business",
  strategy: "records.edit.strategy",
};

export const recordEditGroupLabels: Record<RecordEditGroup, string> = {
  basic: "基本資料／助理補資料",
  progress: "開發狀態／追蹤進度",
  business: "商業價值",
  strategy: "策略思考",
};

export function hasFineGrainedRecordEditPermissions(permissionCodes: readonly PermissionCode[]) {
  return recordEditPermissionCodes.some((code) => permissionCodes.includes(code));
}

export function getRecordEditCapabilities(
  permissionCodes: readonly PermissionCode[] = [],
  options: { isCreate?: boolean; readOnly?: boolean } = {},
): RecordEditCapabilities {
  if (options.readOnly) {
    return { basic: false, progress: false, business: false, strategy: false };
  }

  if (options.isCreate && permissionCodes.includes("records.create")) {
    return { basic: true, progress: true, business: true, strategy: true };
  }

  const hasFineGrainedPermissions = hasFineGrainedRecordEditPermissions(permissionCodes);
  const legacyFullEdit = permissionCodes.includes("records.edit") && !hasFineGrainedPermissions;

  return {
    basic: legacyFullEdit || permissionCodes.includes(groupPermissionCode.basic),
    progress: legacyFullEdit || permissionCodes.includes(groupPermissionCode.progress),
    business: legacyFullEdit || permissionCodes.includes(groupPermissionCode.business),
    strategy: legacyFullEdit || permissionCodes.includes(groupPermissionCode.strategy),
  };
}

export function canEditAnyRecordGroup(capabilities: RecordEditCapabilities) {
  return Object.values(capabilities).some(Boolean);
}
