import { requirePermission } from "@/features/auth/service";
import type { AuthContext } from "@/features/auth/types";
import {
  findSampleInventory,
  insertSampleInventoryItem,
  softDeleteSampleInventoryItem,
  updateSampleInventoryItem,
} from "@/features/inventory/repository";
import { hasSampleRecordReferencingInventory } from "@/features/samples/repository";
import type { SampleInventoryInput } from "@/features/inventory/schema";

export async function listSampleInventory() {
  await requirePermission("inventory.view");
  return findSampleInventory();
}

export async function listSampleInventoryForAuth(auth: AuthContext) {
  if (!auth.permissions.includes("inventory.view")) throw new Error("FORBIDDEN");
  return findSampleInventory();
}

export async function saveSampleInventoryItem(input: SampleInventoryInput) {
  const auth = await requirePermission("inventory.manage");
  return input.id ? updateSampleInventoryItem(input, auth.userId) : insertSampleInventoryItem(input, auth.userId);
}

export async function deleteSampleInventoryItem(id: string) {
  const auth = await requirePermission("inventory.manage");
  const isReferenced = await hasSampleRecordReferencingInventory(id);
  if (isReferenced) {
    throw new Error("此樣品庫存已被送樣紀錄使用，為避免歷史紀錄失去對應樣品，請先處理相關送樣紀錄後再刪除。");
  }
  await softDeleteSampleInventoryItem(id, auth.userId);
}
