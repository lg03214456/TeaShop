import { requirePermission } from "@/features/auth/service";
import type { AuthContext } from "@/features/auth/types";
import { findSampleInventory } from "@/features/inventory/repository";
import { findSampleRecords, insertSampleRecord, softDeleteSampleRecord, updateSampleRecord } from "@/features/samples/repository";
import type { SampleRecordInput } from "@/features/samples/schema";

export async function listSampleRecords() {
  await requirePermission("samples.view");
  return findSampleRecords();
}

export async function listSampleRecordsForAuth(auth: AuthContext) {
  if (!auth.permissions.includes("samples.view")) throw new Error("FORBIDDEN");
  return findSampleRecords();
}

export async function saveSampleRecord(input: SampleRecordInput) {
  const auth = await requirePermission("samples.manage");
  await validateSampleQuantities(input);
  return input.id ? updateSampleRecord(input, auth.userId) : insertSampleRecord(input, auth.userId);
}

export async function deleteSampleRecord(id: string) {
  const auth = await requirePermission("samples.manage");
  await softDeleteSampleRecord(id, auth.userId);
}

async function validateSampleQuantities(input: SampleRecordInput) {
  const inventoryItems = await findSampleInventory();
  const inventoryMap = new Map(inventoryItems.map((item) => [item.id, item]));
  const requestedQuantityByInventoryId = new Map<string, number>();

  for (const item of input.sampleItems) {
    requestedQuantityByInventoryId.set(
      item.sampleInventoryId,
      (requestedQuantityByInventoryId.get(item.sampleInventoryId) ?? 0) + item.quantity,
    );
  }

  for (const [sampleInventoryId, requestedQuantity] of requestedQuantityByInventoryId) {
    const inventoryItem = inventoryMap.get(sampleInventoryId);
    if (!inventoryItem) {
      throw new Error("選取的樣品不存在於樣品庫存，請重新整理後再試。");
    }

    if (requestedQuantity > inventoryItem.quantity) {
      throw new Error(`「${inventoryItem.sampleName}」送樣數量 ${requestedQuantity} ${inventoryItem.unit} 超過目前庫存 ${inventoryItem.quantity} ${inventoryItem.unit}。`);
    }
  }
}
