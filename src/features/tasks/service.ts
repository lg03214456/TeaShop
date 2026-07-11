import { requirePermission } from "@/features/auth/service";
import { findCustomerTasks, insertCustomerTask, softDeleteCustomerTask, updateCustomerTask } from "@/features/tasks/repository";
import type { CustomerTaskInput } from "@/features/tasks/schema";

export async function listCustomerTasks() {
  await requirePermission("tasks.view");
  return findCustomerTasks();
}

export async function saveCustomerTask(input: CustomerTaskInput) {
  const auth = await requirePermission("tasks.manage");
  return input.id ? updateCustomerTask(input, auth.userId) : insertCustomerTask(input, auth.userId);
}

export async function deleteCustomerTask(id: string) {
  const auth = await requirePermission("tasks.manage");
  await softDeleteCustomerTask(id, auth.userId);
}
