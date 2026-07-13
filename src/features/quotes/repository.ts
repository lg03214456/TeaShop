import { createClient } from "@/lib/supabase/server";
import type { QuotationInput } from "@/features/quotes/schema";
import type { Quotation, QuotationItem } from "@/features/quotes/types";

type QuotationRow = Record<string, unknown>;
type QuotationItemRow = Record<string, unknown>;
type SupabaseQuoteError = { code?: string; message?: string };

function isMissingQuotationTable(error: SupabaseQuoteError) {
  return error.code === "PGRST205"
    || error.code === "42P01"
    || error.message?.includes("quotations")
    || error.message?.includes("quotation_items");
}

function missingQuotationTableMessage() {
  return "尚未建立報價單資料表，請先在 Supabase 執行 supabase/migrations/010_quotations_standalone.sql。";
}

function mapQuotationItem(row: QuotationItemRow): QuotationItem {
  return {
    id: row.id as string,
    quotationId: row.quotation_id as string,
    productImagePath: row.product_image_path as string | null,
    productName: row.product_name as string,
    specification: row.specification as string | null,
    unit: row.unit as string,
    quantity: Number(row.quantity),
    unitPrice: Number(row.unit_price),
    subtotal: Number(row.subtotal),
    sortOrder: row.sort_order as number,
    note: row.note as string | null,
    version: row.version as number,
  };
}

function mapQuotation(row: QuotationRow, items: QuotationItem[]): Quotation {
  const totalAmount = items.reduce((sum, item) => sum + item.subtotal, 0);
  return {
    id: row.id as string,
    customerId: row.customer_id as string,
    quotationNo: row.quotation_no as string,
    quoteDate: row.quote_date as string,
    status: row.status as Quotation["status"],
    quotationAttachmentPath: row.quotation_attachment_path as string | null,
    note: row.note as string | null,
    createdAt: row.created_at as string,
    createdBy: row.created_by as string | null,
    updatedAt: row.updated_at as string,
    updatedBy: row.updated_by as string | null,
    version: row.version as number,
    items,
    totalAmount,
  };
}

function toQuotationPayload(input: QuotationInput) {
  return {
    customer_id: input.customerId,
    quote_date: input.quoteDate ?? new Date().toISOString().slice(0, 10),
    status: input.status,
    quotation_attachment_path: input.quotationAttachmentPath ?? null,
    note: input.note ?? null,
  };
}

function toQuotationItemPayload(quotationId: string, item: QuotationInput["items"][number], index: number) {
  return {
    quotation_id: quotationId,
    product_image_path: item.productImagePath ?? null,
    product_name: item.productName,
    specification: item.specification ?? null,
    unit: item.unit,
    quantity: item.quantity,
    unit_price: item.unitPrice,
    sort_order: item.sortOrder ?? index,
    note: item.note ?? null,
  };
}

export async function findQuotations(): Promise<Quotation[]> {
  const supabase = await createClient();
  const { data: quotationRows, error: quotationError } = await supabase
    .from("quotations")
    .select("*")
    .eq("is_deleted", false)
    .order("quote_date", { ascending: false })
    .order("created_at", { ascending: false });

  if (quotationError) {
    if (isMissingQuotationTable(quotationError)) return [];
    throw quotationError;
  }

  const quotationIds = (quotationRows ?? []).map((row) => row.id as string);
  if (!quotationIds.length) return [];

  const { data: itemRows, error: itemError } = await supabase
    .from("quotation_items")
    .select("*")
    .in("quotation_id", quotationIds)
    .eq("is_deleted", false)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (itemError) {
    if (isMissingQuotationTable(itemError)) return [];
    throw itemError;
  }

  const itemsByQuotationId = new Map<string, QuotationItem[]>();
  for (const row of itemRows ?? []) {
    const item = mapQuotationItem(row);
    itemsByQuotationId.set(item.quotationId, [...(itemsByQuotationId.get(item.quotationId) ?? []), item]);
  }

  return (quotationRows ?? []).map((row) => mapQuotation(row, itemsByQuotationId.get(row.id as string) ?? []));
}

export async function insertQuotation(input: QuotationInput, userId: string): Promise<Quotation> {
  const supabase = await createClient();
  const { data: quotation, error: quotationError } = await supabase
    .from("quotations")
    .insert({ ...toQuotationPayload(input), created_by: userId, updated_by: userId })
    .select("*")
    .single();

  if (quotationError) {
    if (isMissingQuotationTable(quotationError)) throw new Error(missingQuotationTableMessage());
    throw quotationError;
  }

  const { data: items, error: itemError } = await supabase
    .from("quotation_items")
    .insert(input.items.map((item, index) => toQuotationItemPayload(quotation.id as string, item, index)))
    .select("*")
    .order("sort_order", { ascending: true });

  if (itemError) {
    if (isMissingQuotationTable(itemError)) throw new Error(missingQuotationTableMessage());
    throw itemError;
  }

  return mapQuotation(quotation, (items ?? []).map(mapQuotationItem));
}

export async function updateQuotation(input: QuotationInput, userId: string): Promise<Quotation> {
  if (!input.id || !input.version) throw new Error("缺少報價單版本資訊，請重新整理後再試。");

  const supabase = await createClient();
  const { data: quotation, error: quotationError } = await supabase
    .from("quotations")
    .update({ ...toQuotationPayload(input), updated_by: userId, updated_at: new Date().toISOString(), version: input.version + 1 })
    .eq("id", input.id)
    .eq("version", input.version)
    .eq("is_deleted", false)
    .select("*")
    .maybeSingle();

  if (quotationError) {
    if (isMissingQuotationTable(quotationError)) throw new Error(missingQuotationTableMessage());
    throw quotationError;
  }
  if (!quotation) throw new Error("報價單已被其他人更新，請重新整理後再試。");

  const { error: deleteError } = await supabase
    .from("quotation_items")
    .update({ is_deleted: true })
    .eq("quotation_id", input.id)
    .eq("is_deleted", false);

  if (deleteError) throw deleteError;

  const { data: items, error: itemError } = await supabase
    .from("quotation_items")
    .insert(input.items.map((item, index) => toQuotationItemPayload(input.id as string, item, index)))
    .select("*")
    .order("sort_order", { ascending: true });

  if (itemError) {
    if (isMissingQuotationTable(itemError)) throw new Error(missingQuotationTableMessage());
    throw itemError;
  }

  return mapQuotation(quotation, (items ?? []).map(mapQuotationItem));
}
