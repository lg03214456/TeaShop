import { requirePermission } from "@/features/auth/service";
import { findQuotations, insertQuotation, updateQuotation } from "@/features/quotes/repository";
import type { QuotationInput } from "@/features/quotes/schema";

export async function listQuotations() {
  await requirePermission("quotes.view");
  return findQuotations();
}

export async function saveQuotation(input: QuotationInput) {
  const auth = await requirePermission("quotes.manage");
  return input.id ? updateQuotation(input, auth.userId) : insertQuotation(input, auth.userId);
}
