"use client";

import { useMemo, useState } from "react";
import { saveQuotationAction } from "@/features/quotes/actions";
import { quotationStatuses, type Quotation, type QuotationStatus } from "@/features/quotes/types";
import type { CustomerRecord } from "@/features/records/types";

type QuotationItemDraft = {
  id?: string;
  productImagePath: string;
  productName: string;
  specification: string;
  unit: string;
  quantity: string;
  unitPrice: string;
  note: string;
};

type QuotationDraft = {
  id?: string;
  version?: number;
  customerId: string;
  quoteDate: string;
  status: QuotationStatus;
  quotationAttachmentPath: string;
  note: string;
  items: QuotationItemDraft[];
};

const quotationUnits = ["包", "袋", "盒", "箱", "罐", "瓶", "公斤", "公克", "台斤", "件", "組", "份"];

const emptyItem: QuotationItemDraft = {
  productImagePath: "",
  productName: "",
  specification: "",
  unit: "包",
  quantity: "1",
  unitPrice: "0",
  note: "",
};

function createEmptyDraft(customerId = ""): QuotationDraft {
  return {
    customerId,
    quoteDate: new Date().toISOString().slice(0, 10),
    status: "待回覆",
    quotationAttachmentPath: "",
    note: "",
    items: [{ ...emptyItem }],
  };
}

function toDraft(quotation: Quotation): QuotationDraft {
  return {
    id: quotation.id,
    version: quotation.version,
    customerId: quotation.customerId,
    quoteDate: quotation.quoteDate,
    status: quotation.status,
    quotationAttachmentPath: quotation.quotationAttachmentPath ?? "",
    note: quotation.note ?? "",
    items: quotation.items.length ? quotation.items.map((item) => ({
      id: item.id,
      productImagePath: item.productImagePath ?? "",
      productName: item.productName,
      specification: item.specification ?? "",
      unit: item.unit,
      quantity: String(item.quantity),
      unitPrice: String(item.unitPrice),
      note: item.note ?? "",
    })) : [{ ...emptyItem }],
  };
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("zh-TW", {
    style: "currency",
    currency: "TWD",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("zh-TW", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Taipei",
  }).format(new Date(value));
}

function statusTone(status: QuotationStatus) {
  if (status === "已成交") return "bg-emerald-50 text-emerald-700";
  if (status === "議價中") return "bg-orange-50 text-orange-700";
  if (status === "未成交") return "bg-slate-100 text-slate-600";
  return "bg-amber-50 text-amber-700";
}

export function QuotationManagementView({
  customers,
  initialQuotations,
  canManage,
  onQuotationsChange,
  focusedCustomerId,
}: {
  customers: CustomerRecord[];
  initialQuotations: Quotation[];
  canManage: boolean;
  onQuotationsChange?: (quotations: Quotation[]) => void;
  focusedCustomerId?: string | null;
}) {
  const [quotations, setQuotations] = useState(initialQuotations);
  const defaultCustomerId = focusedCustomerId ?? customers[0]?.id ?? "";
  const focusedCustomer = focusedCustomerId ? customers.find((customer) => customer.id === focusedCustomerId) : undefined;
  const selectableCustomers = focusedCustomer ? [focusedCustomer] : customers;
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<QuotationStatus | "all">("all");
  const [customerFilter, setCustomerFilter] = useState("all");
  const [draft, setDraft] = useState<QuotationDraft>(createEmptyDraft(defaultCustomerId));
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const customerMap = useMemo(() => new Map(customers.map((customer) => [customer.id, customer])), [customers]);
  const baseQuotations = focusedCustomerId
    ? quotations.filter((quotation) => quotation.customerId === focusedCustomerId)
    : quotations;
  const visibleQuotations = baseQuotations.filter((quotation) => {
    const customer = customerMap.get(quotation.customerId);
    const keyword = query.trim().toLowerCase();
    const matchesQuery = !keyword
      || quotation.quotationNo.toLowerCase().includes(keyword)
      || quotation.note?.toLowerCase().includes(keyword)
      || customer?.name.toLowerCase().includes(keyword)
      || quotation.items.some((item) => item.productName.toLowerCase().includes(keyword));
    const matchesStatus = statusFilter === "all" || quotation.status === statusFilter;
    const matchesCustomer = focusedCustomerId || customerFilter === "all" || quotation.customerId === customerFilter;
    return matchesQuery && matchesStatus && matchesCustomer;
  });

  const updateQuotations = (nextQuotations: Quotation[]) => {
    setQuotations(nextQuotations);
    onQuotationsChange?.(nextQuotations);
  };

  const resetDraft = () => {
    setDraft(createEmptyDraft(defaultCustomerId));
    setIsEditing(false);
  };

  const updateItem = (index: number, patch: Partial<QuotationItemDraft>) => {
    setDraft((current) => ({
      ...current,
      items: current.items.map((item, itemIndex) => itemIndex === index ? { ...item, ...patch } : item),
    }));
  };

  const removeItem = (index: number) => {
    setDraft((current) => ({
      ...current,
      items: current.items.length <= 1 ? current.items : current.items.filter((_, itemIndex) => itemIndex !== index),
    }));
  };

  const save = async () => {
    if (saving || !canManage) return;
    setSaving(true);
    setMessage("");
    setError("");

    const result = await saveQuotationAction({
      id: draft.id,
      version: draft.version,
      customerId: draft.customerId,
      quoteDate: draft.quoteDate,
      status: draft.status,
      quotationAttachmentPath: draft.quotationAttachmentPath,
      note: draft.note,
      items: draft.items.map((item, index) => ({
        ...item,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        sortOrder: index,
      })),
    });

    setSaving(false);

    if (!result.ok) {
      setError(result.message);
      return;
    }

    updateQuotations([
      result.quotation,
      ...quotations.filter((quotation) => quotation.id !== result.quotation.id),
    ].sort((a, b) => b.quoteDate.localeCompare(a.quoteDate)));
    setMessage(draft.id ? "報價單已更新。" : "報價單已建立。");
    resetDraft();
  };

  const canSave = canManage
    && draft.customerId
    && draft.items.some((item) => item.productName.trim())
    && draft.items.every((item) => item.productName.trim() && item.unit.trim() && Number(item.quantity) > 0 && Number(item.unitPrice) >= 0);

  const rememberSelectedFile = (file: File | undefined, onSelected: (path: string) => void) => {
    if (!file) return;
    // 第一版先記檔名，避免手打路徑造成誤解；之後接 Supabase Storage 時改成回寫 storage path。
    onSelected(file.name);
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">報價單管理</h2>
            <p className="mt-1 text-sm text-slate-500">報價單獨立管理，不會扣樣品庫存，也不影響正式庫存。</p>
          </div>
          <button
            type="button"
            disabled={!canManage || !selectableCustomers.length}
            onClick={() => {
              setDraft(createEmptyDraft(defaultCustomerId));
              setMessage("");
              setError("");
              setIsEditing(true);
            }}
            className="rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-45"
          >
            ＋ 新增報價單
          </button>
        </div>

        {!canManage && <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-700">目前帳號只能查看報價單，沒有新增或編輯權限。</p>}
        {!customers.length && <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-700">尚未建立廠家資料，需先建立廠家才能新增報價單。</p>}
        {focusedCustomer && (
          <div className="mt-4 rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            <span className="font-bold">已綁定廠家：</span>{focusedCustomer.name}
            <span className="ml-2 text-emerald-700">新增報價單會自動帶入此廠家。</span>
          </div>
        )}
        {!focusedCustomer && (
          <div className="mt-5 grid gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 md:grid-cols-[1fr_180px_220px]">
            <label className="text-xs font-bold text-slate-500">
              關鍵字
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="搜尋報價單編號、廠家、商品..."
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-normal text-slate-700 outline-none focus:border-emerald-500"
              />
            </label>
            <label className="text-xs font-bold text-slate-500">
              報價狀態
              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value as QuotationStatus | "all")}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-normal text-slate-700 outline-none focus:border-emerald-500"
              >
                <option value="all">全部狀態</option>
                {quotationStatuses.map((status) => <option key={status} value={status}>{status}</option>)}
              </select>
            </label>
            <label className="text-xs font-bold text-slate-500">
              對應廠家
              <select
                value={customerFilter}
                onChange={(event) => setCustomerFilter(event.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-normal text-slate-700 outline-none focus:border-emerald-500"
              >
                <option value="all">全部廠家</option>
                {customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.name}</option>)}
              </select>
            </label>
          </div>
        )}
        {message && <p className="mt-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{message}</p>}
        {error && <p className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
      </section>

      {isEditing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) resetDraft(); }}>
        <section className="h-[940px] max-h-[calc(100vh-1rem)] w-full max-w-7xl overflow-y-auto rounded-3xl border border-[#d8c9a9] bg-[#fffdf8] p-6 shadow-2xl" onMouseDown={(event) => event.stopPropagation()}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="font-semibold text-slate-900">{draft.id ? "編輯報價單" : "新增報價單"}</h3>
              <p className="mt-1 text-sm text-slate-500">報價品項是獨立叫料內容，不連動樣品庫存。</p>
            </div>
            <button type="button" onClick={resetDraft} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-600">取消</button>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            <label className="text-sm font-semibold text-slate-700">
              對應廠商 *
              <select
                value={draft.customerId}
                disabled={Boolean(focusedCustomer)}
                onChange={(event) => setDraft((current) => ({ ...current, customerId: event.target.value }))}
                className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 font-normal disabled:bg-slate-100 disabled:text-slate-500"
              >
                {selectableCustomers.map((customer) => <option key={customer.id} value={customer.id}>{customer.name}</option>)}
              </select>
              {focusedCustomer && <span className="mt-1 block text-xs font-normal text-slate-500">從廠家進入時，報價單會固定綁定此廠家。</span>}
            </label>
            <label className="text-sm font-semibold text-slate-700">
              報價日期
              <input type="date" value={draft.quoteDate} onChange={(event) => setDraft((current) => ({ ...current, quoteDate: event.target.value }))} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 font-normal" />
            </label>
            <label className="text-sm font-semibold text-slate-700">
              報價狀態
              <select value={draft.status} onChange={(event) => setDraft((current) => ({ ...current, status: event.target.value as QuotationStatus }))} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 font-normal">
                {quotationStatuses.map((status) => <option key={status}>{status}</option>)}
              </select>
            </label>
          </div>

          <label className="mt-5 block text-sm font-semibold text-slate-700">
            報價單附件
            <span className="mt-2 flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-dashed border-slate-300 bg-white px-4 py-3 font-normal text-slate-600">
              <span className="truncate">{draft.quotationAttachmentPath || "選擇 PDF / Excel / 圖片附件"}</span>
              <span className="shrink-0 rounded-lg bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">選擇檔案</span>
              <input
                type="file"
                accept="image/*,.pdf,.xlsx,.xls"
                onChange={(event) => rememberSelectedFile(event.target.files?.[0], (path) => setDraft((current) => ({ ...current, quotationAttachmentPath: path })))}
                className="sr-only"
              />
            </span>
          </label>

          <div className="mt-6 space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="font-semibold text-slate-900">報價品項</h4>
              <button type="button" onClick={() => setDraft((current) => ({ ...current, items: [...current.items, { ...emptyItem }] }))} className="rounded-xl border border-emerald-200 bg-white px-3 py-2 text-sm font-semibold text-emerald-700">
                ＋ 新增品項
              </button>
            </div>
            {draft.items.map((item, index) => {
              const subtotal = Number(item.quantity || 0) * Number(item.unitPrice || 0);
              return (
                <div key={index} className="rounded-2xl border border-slate-200 bg-white p-4">
                  <div className="grid gap-3 lg:grid-cols-[1.4fr_1fr_80px_90px_110px_auto] lg:items-end">
                    <label className="text-xs font-semibold text-slate-600">
                      商品名稱 *
                      <input value={item.productName} onChange={(event) => updateItem(index, { productName: event.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                    </label>
                    <label className="text-xs font-semibold text-slate-600">
                      規格／包裝量
                      <input value={item.specification} onChange={(event) => updateItem(index, { specification: event.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                    </label>
                    <label className="text-xs font-semibold text-slate-600">
                      單位 *
                      <select value={item.unit} onChange={(event) => updateItem(index, { unit: event.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm">
                        {quotationUnits.map((unit) => <option key={unit}>{unit}</option>)}
                      </select>
                    </label>
                    <label className="text-xs font-semibold text-slate-600">
                      數量 *
                      <input type="number" min="0.01" step="0.01" value={item.quantity} onChange={(event) => updateItem(index, { quantity: event.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                    </label>
                    <label className="text-xs font-semibold text-slate-600">
                      單價 *
                      <input type="number" min="0" step="0.01" value={item.unitPrice} onChange={(event) => updateItem(index, { unitPrice: event.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                    </label>
                    <button type="button" onClick={() => removeItem(index)} disabled={draft.items.length <= 1} className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-700 disabled:opacity-40">
                      刪除
                    </button>
                  </div>
                  <div className="mt-3 grid gap-3 md:grid-cols-2">
                    <label className="text-xs font-semibold text-slate-600">
                      商品圖片
                      <span className="mt-1 flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-dashed border-slate-300 bg-white px-3 py-2 text-sm text-slate-600">
                        <span className="truncate">{item.productImagePath || "選擇商品圖片"}</span>
                        <span className="shrink-0 rounded-lg bg-emerald-50 px-2 py-1 text-[11px] font-bold text-emerald-700">選圖</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(event) => rememberSelectedFile(event.target.files?.[0], (path) => updateItem(index, { productImagePath: path }))}
                          className="sr-only"
                        />
                      </span>
                    </label>
                    <label className="text-xs font-semibold text-slate-600">
                      品項備註
                      <input value={item.note} onChange={(event) => updateItem(index, { note: event.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                    </label>
                  </div>
                  <p className="mt-3 text-right text-sm font-bold text-emerald-700">小計：{formatCurrency(subtotal)}</p>
                </div>
              );
            })}
          </div>

          <label className="mt-5 block text-sm font-semibold text-slate-700">
            備註
            <textarea value={draft.note} onChange={(event) => setDraft((current) => ({ ...current, note: event.target.value }))} className="mt-2 min-h-24 w-full rounded-xl border border-slate-200 p-4 font-normal" />
          </label>

          <button type="button" onClick={save} disabled={saving || !canSave} className="mt-5 w-full rounded-xl bg-emerald-700 py-3 text-white disabled:cursor-not-allowed disabled:opacity-40">
            {saving ? "儲存中…" : draft.id ? "儲存報價單" : "建立報價單"}
          </button>
        </section>
        </div>
      )}

      <section className="grid gap-4 xl:grid-cols-2">
        {visibleQuotations.map((quotation) => {
          const customer = customerMap.get(quotation.customerId);
          return <QuotationCard key={quotation.id} quotation={quotation} customerName={customer?.name} showCustomerName={!focusedCustomer} canManage={canManage} onEdit={() => { setDraft(toDraft(quotation)); setMessage(""); setError(""); setIsEditing(true); }} />;
        })}
        {false && visibleQuotations.map((quotation) => {
          const customer = customerMap.get(quotation.customerId);
          return (
            <article key={quotation.id} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold tracking-wider text-emerald-700">報價單編號 · {quotation.quotationNo}</p>
                  <h2 className="mt-2 font-semibold text-slate-900">{customer?.name ?? "未知廠商"}</h2>
                  <p className="mt-1 text-sm text-slate-400">報價日期：{quotation.quoteDate}</p>
                  <p className="mt-1 text-xs text-slate-400">附件：{quotation.quotationAttachmentPath || "尚未上傳"}</p>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusTone(quotation.status)}`}>{quotation.status}</span>
              </div>
              <div className="mt-5 divide-y divide-slate-100 rounded-xl bg-slate-50 px-4">
                {quotation.items.map((item) => (
                  <div key={item.id} className="grid grid-cols-[44px_1fr_auto] items-center gap-3 py-3 text-sm">
                    <div className="flex size-11 items-center justify-center rounded-lg bg-emerald-100 text-xs font-bold text-emerald-700">{item.productImagePath ? "圖片" : "品"}</div>
                    <div>
                      <p className="font-medium text-slate-700">{item.productName}</p>
                      <p className="mt-1 text-xs text-slate-400">{item.specification || "未填規格"} · {item.unit} · {item.quantity} × {formatCurrency(item.unitPrice)}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-slate-400">小計</p>
                      <p className="font-semibold text-slate-800">{formatCurrency(item.subtotal)}</p>
                    </div>
                  </div>
                ))}
              </div>
              {quotation.note && <p className="mt-3 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-500">備註：{quotation.note}</p>}
              <div className="mt-4 flex items-center justify-between gap-3">
                <div className="text-sm"><span className="text-slate-500">合計</span><strong className="ml-2 text-lg text-slate-900">{formatCurrency(quotation.totalAmount)}</strong></div>
                {canManage && <button type="button" onClick={() => { setDraft(toDraft(quotation)); setMessage(""); setError(""); setIsEditing(true); }} className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600">編輯報價</button>}
              </div>
            </article>
          );
        })}
        {!visibleQuotations.length && <p className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500 xl:col-span-2">{focusedCustomer ? `${focusedCustomer.name} 尚未建立報價單。` : "尚未建立報價單。"}</p>}
      </section>
    </div>
  );
}

function QuotationCard({
  quotation,
  customerName,
  showCustomerName,
  canManage,
  onEdit,
}: {
  quotation: Quotation;
  customerName?: string;
  showCustomerName: boolean;
  canManage: boolean;
  onEdit: () => void;
}) {
  return (
    <article className="rounded-xl border border-[#ded8ce] bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-black text-slate-950">{quotation.quotationNo}</h3>
            {canManage && (
              <button
                type="button"
                onClick={onEdit}
                title="編輯報價單"
                aria-label={`編輯報價單 ${quotation.quotationNo}`}
                className="inline-flex size-8 items-center justify-center rounded-full border border-[#d8c9a9] bg-[#fffaf0] text-sm text-[#286533] transition hover:bg-[#286533] hover:text-white"
              >
                ✎
              </button>
            )}
          </div>
          {showCustomerName && <p className="mt-1 text-sm font-semibold text-slate-600">{customerName ?? "未知廠家"}</p>}
          <p className="mt-1 text-sm text-slate-500">{quotation.quoteDate}</p>
          <p className="mt-1 text-xs text-slate-400">最後更新：{formatDateTime(quotation.updatedAt)} · v{quotation.version}</p>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusTone(quotation.status)}`}>{quotation.status}</span>
      </div>

      <div className="mt-5 divide-y divide-[#e7e0d6] border-b border-[#e7e0d6]">
        {quotation.items.map((item) => (
          <div key={item.id} className="grid grid-cols-[1fr_auto] items-center gap-4 py-3 text-sm">
            <div>
              <p className="font-medium text-slate-800">{item.productName}</p>
              <p className="mt-1 text-xs text-slate-500">{item.specification || "—"}</p>
            </div>
            <p className="whitespace-nowrap text-right font-bold text-slate-950">{item.quantity} {item.unit} × {formatCurrency(item.unitPrice)}</p>
          </div>
        ))}
      </div>

      {quotation.note && <p className="mt-3 rounded-xl bg-[#f7f4ef] px-4 py-3 text-sm text-slate-500">備註：{quotation.note}</p>}

      <div className="mt-4 flex items-center justify-between gap-3">
        {false && canManage ? (
          <button type="button" onClick={onEdit} className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600">編輯報價</button>
        ) : (
          <span />
        )}
        <div className="text-right text-sm">
          <span className="text-slate-500">合計</span>
          <strong className="ml-4 text-lg font-black text-emerald-700">{formatCurrency(quotation.totalAmount)}</strong>
        </div>
      </div>
    </article>
  );
}
