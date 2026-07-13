"use client";

import { useMemo, useState } from "react";
import { deleteSampleRecordAction, saveSampleRecordAction } from "@/features/samples/actions";
import { sampleRecordStatuses, type SampleRecord, type SampleRecordItem, type SampleRecordStatus } from "@/features/samples/types";
import type { SampleInventoryItem } from "@/features/inventory/types";
import type { CustomerRecord } from "@/features/records/types";

const categoryTones: Record<string, string> = {
  茶葉: "bg-emerald-50 text-emerald-700 border-emerald-200",
  茶包: "bg-amber-50 text-amber-800 border-amber-200",
  調味茶: "bg-pink-50 text-pink-700 border-pink-200",
  "特殊OEM/其他": "bg-violet-50 text-violet-700 border-violet-200",
  其他: "bg-slate-100 text-slate-700 border-slate-200",
};

type SampleDraft = {
  id?: string;
  version?: number;
  customerId: string;
  sampleItems: SampleRecordItem[];
  sentAt: string;
  sentByName: string;
  status: SampleRecordStatus;
  customerFeedback: string;
  nextFollowUpDate: string;
  note: string;
};

function createEmptyDraft(customerId = ""): SampleDraft {
  return {
    customerId,
    sampleItems: [],
    sentAt: "",
    sentByName: "",
    status: "待準備",
    customerFeedback: "",
    nextFollowUpDate: "",
    note: "",
  };
}

function toDraft(record: SampleRecord): SampleDraft {
  return {
    id: record.id,
    version: record.version,
    customerId: record.customerId,
    sampleItems: record.sampleItems,
    sentAt: record.sentAt ?? "",
    sentByName: record.sentByName ?? "",
    status: record.status,
    customerFeedback: record.customerFeedback ?? "",
    nextFollowUpDate: record.nextFollowUpDate ?? "",
    note: record.note ?? "",
  };
}

function toneFor(sample: string, inventoryItems: SampleInventoryItem[]) {
  const inventoryItem = inventoryItems.find((item) => item.sampleName === sample);
  if (!inventoryItem) return "bg-violet-50 text-violet-700 border-violet-200";
  return categoryTones[inventoryItem.category] ?? categoryTones.其他;
}

function formatDate(value?: string | null) {
  if (!value) return "尚未填寫";
  return new Intl.DateTimeFormat("zh-TW", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(value));
}

function statusTone(status: SampleRecordStatus) {
  if (status === "完成") return "bg-emerald-50 text-emerald-700";
  if (status === "已寄出" || status === "已收到") return "bg-sky-50 text-sky-700";
  if (status === "待回覆") return "bg-orange-50 text-orange-700";
  return "bg-amber-50 text-amber-700";
}

export function SampleManagementView({
  customers,
  inventoryItems,
  initialRecords,
  canManage,
  onRecordsChange,
}: {
  customers: CustomerRecord[];
  inventoryItems: SampleInventoryItem[];
  initialRecords: SampleRecord[];
  canManage: boolean;
  onRecordsChange?: (records: SampleRecord[]) => void;
}) {
  const [records, setRecords] = useState(initialRecords);
  const [draft, setDraft] = useState<SampleDraft>(createEmptyDraft(customers[0]?.id ?? ""));
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<SampleRecord | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const customerMap = useMemo(() => new Map(customers.map((customer) => [customer.id, customer])), [customers]);
  const groupedInventoryItems = useMemo(() => {
    const groups = new Map<string, SampleInventoryItem[]>();
    for (const item of inventoryItems) {
      groups.set(item.category, [...(groups.get(item.category) ?? []), item]);
    }
    return [...groups.entries()].sort(([categoryA], [categoryB]) => categoryA.localeCompare(categoryB, "zh-Hant"));
  }, [inventoryItems]);

  const updateRecords = (nextRecords: SampleRecord[]) => {
    setRecords(nextRecords);
    onRecordsChange?.(nextRecords);
  };

  const resetDraft = () => {
    setDraft(createEmptyDraft(customers[0]?.id ?? ""));
    setIsEditing(false);
  };

  const toggleInventoryItem = (item: SampleInventoryItem) => {
    setDraft((current) => ({
      ...current,
      sampleItems: current.sampleItems.some((sampleItem) => sampleItem.sampleInventoryId === item.id)
        ? current.sampleItems.filter((sampleItem) => sampleItem.sampleInventoryId !== item.id)
        : [
          ...current.sampleItems,
          {
            sampleInventoryId: item.id,
            sampleName: item.sampleName,
            category: item.category,
            quantity: 1,
            unit: item.unit,
          },
        ],
    }));
  };

  const updateSampleQuantity = (sampleInventoryId: string | null, quantity: string) => {
    const normalizedQuantity = Math.max(1, Math.floor(Number(quantity) || 1));
    setDraft((current) => ({
      ...current,
      sampleItems: current.sampleItems.map((item) =>
        item.sampleInventoryId === sampleInventoryId ? { ...item, quantity: normalizedQuantity } : item,
      ),
    }));
  };

  const save = async () => {
    if (saving || !canManage) return;
    setSaving(true);
    setMessage("");
    setError("");

    const result = await saveSampleRecordAction({
      id: draft.id,
      version: draft.version,
      customerId: draft.customerId,
      sampleItems: draft.sampleItems,
      sentAt: draft.sentAt,
      sentByName: draft.sentByName,
      status: draft.status,
      customerFeedback: draft.customerFeedback,
      nextFollowUpDate: draft.nextFollowUpDate,
      note: draft.note,
    });

    setSaving(false);

    if (!result.ok) {
      setError(result.message);
      return;
    }

    updateRecords([
      result.record,
      ...records.filter((record) => record.id !== result.record.id),
    ].sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
    setMessage(draft.id ? "樣品紀錄已更新。" : "送樣紀錄已建立。");
    resetDraft();
  };

  const remove = async () => {
    if (!deleteTarget || deleting || !canManage) return;

    setDeleting(true);
    setMessage("");
    setError("");
    const result = await deleteSampleRecordAction(deleteTarget.id);
    setDeleting(false);

    if (!result.ok) {
      setError(result.message);
      setDeleteTarget(null);
      return;
    }

    updateRecords(records.filter((record) => record.id !== deleteTarget.id));
    if (draft.id === deleteTarget.id) resetDraft();
    setMessage(result.message);
    setDeleteTarget(null);
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">樣品需求與送樣紀錄</h2>
            <p className="mt-1 text-sm text-slate-500">樣品選項來自樣品庫存；若要新增茶葉或茶包種類，請先到樣品庫存新增。</p>
          </div>
          <button
            type="button"
            disabled={!canManage || !customers.length || !inventoryItems.length}
            onClick={() => {
              setDraft(createEmptyDraft(customers[0]?.id ?? ""));
              setMessage("");
              setError("");
              setIsEditing(true);
            }}
            className="rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-45"
          >
            ＋ 新增送樣紀錄
          </button>
        </div>

        {!canManage && <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-700">目前帳號只能查看樣品紀錄，沒有新增或編輯權限。</p>}
        {!customers.length && <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-700">尚未建立廠家資料，需先建立廠家才能新增送樣紀錄。</p>}
        {!inventoryItems.length && <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-700">尚未建立樣品庫存，需先到樣品庫存新增茶葉、茶包或其他樣品，才能建立送樣紀錄。</p>}
        {message && <p className="mt-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{message}</p>}
        {error && <p className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
      </section>

      {isEditing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) resetDraft(); }}>
        <section className="h-[900px] max-h-[calc(100vh-1rem)] w-full max-w-6xl overflow-y-auto rounded-3xl border border-[#d8c9a9] bg-[#fffdf8] p-6 shadow-2xl" onMouseDown={(event) => event.stopPropagation()}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="font-semibold text-slate-900">{draft.id ? "編輯送樣紀錄" : "新增送樣紀錄"}</h3>
              <p className="mt-1 text-sm text-slate-500">樣品需求、狀態、回饋與下次追蹤日期會寫入資料庫。</p>
            </div>
            <button type="button" onClick={resetDraft} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-600">取消</button>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-semibold text-slate-700">
              對應廠商 *
              <select
                value={draft.customerId}
                onChange={(event) => setDraft((current) => ({ ...current, customerId: event.target.value }))}
                className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 font-normal"
              >
                {customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.name}</option>)}
              </select>
            </label>
            <label className="text-sm font-semibold text-slate-700">
              送樣人 *
              <input
                value={draft.sentByName}
                onChange={(event) => setDraft((current) => ({ ...current, sentByName: event.target.value }))}
                placeholder="業務或助理姓名"
                className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 font-normal"
              />
            </label>
          </div>

          <div className="mt-5 space-y-4">
            <div>
              <p className="text-sm font-semibold text-slate-700">樣品需求（可複選） *</p>
              <p className="mt-1 text-xs text-slate-500">以下選項直接讀取樣品庫存；庫存為 0 的項目會顯示但不可選。</p>
            </div>
            {groupedInventoryItems.map(([category, items]) => (
              <div key={category}>
                <p className="mb-2 text-xs font-semibold text-slate-500">{category}</p>
                <div className="flex flex-wrap gap-2">
                  {items.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      disabled={item.quantity <= 0}
                      onClick={() => toggleInventoryItem(item)}
                      className={`rounded-lg border px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40 ${draft.sampleItems.some((sampleItem) => sampleItem.sampleInventoryId === item.id) ? "border-slate-800 bg-slate-800 text-white" : categoryTones[category] ?? categoryTones.其他}`}
                    >
                      {item.sampleName}
                      <span className="ml-1 text-[11px] opacity-70">({item.quantity} {item.unit})</span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
            {draft.sampleItems.some((sample) => !sample.sampleInventoryId || !inventoryItems.some((item) => item.id === sample.sampleInventoryId)) && (
              <div>
                <p className="mb-2 text-xs font-semibold text-violet-700">歷史或庫存外項目</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {draft.sampleItems.filter((sample) => !sample.sampleInventoryId || !inventoryItems.some((item) => item.id === sample.sampleInventoryId)).map((sample) => (
                    <button key={sample.sampleName} type="button" onClick={() => setDraft((current) => ({ ...current, sampleItems: current.sampleItems.filter((item) => item.sampleName !== sample.sampleName) }))} className="rounded-lg border border-violet-200 bg-violet-50 px-3 py-2 text-sm text-violet-700">
                      {sample.sampleName} ×
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {draft.sampleItems.length > 0 && (
            <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-4">
              <p className="text-sm font-semibold text-slate-700">送樣數量 *</p>
              <div className="mt-3 space-y-3">
                {draft.sampleItems.map((sampleItem) => {
                  const inventoryItem = inventoryItems.find((item) => item.id === sampleItem.sampleInventoryId);
                  const isOverStock = Boolean(inventoryItem && sampleItem.quantity > inventoryItem.quantity);

                  return (
                    <div key={sampleItem.sampleInventoryId ?? sampleItem.sampleName} className="grid gap-3 rounded-xl bg-slate-50 p-3 sm:grid-cols-[1fr_150px_auto] sm:items-center">
                      <div>
                        <p className="font-semibold text-slate-800">{sampleItem.sampleName}</p>
                        <p className={`mt-1 text-xs ${isOverStock ? "text-rose-600" : "text-slate-500"}`}>
                          庫存：{inventoryItem?.quantity ?? "未知"} {sampleItem.unit ?? inventoryItem?.unit ?? ""}
                          {isOverStock ? "，已超過庫存" : ""}
                        </p>
                      </div>
                      <label className="text-xs font-semibold text-slate-600">
                        數量
                        <input
                          type="number"
                          min="1"
                          max={inventoryItem?.quantity}
                          value={sampleItem.quantity}
                          onChange={(event) => updateSampleQuantity(sampleItem.sampleInventoryId, event.target.value)}
                          className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm outline-none ${isOverStock ? "border-rose-300 bg-rose-50" : "border-slate-200 bg-white"}`}
                        />
                      </label>
                      <span className="text-sm font-bold text-slate-600">{sampleItem.unit ?? inventoryItem?.unit}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            <label className="text-sm font-semibold text-slate-700">
              送樣日期
              <input type="date" value={draft.sentAt} onChange={(event) => setDraft((current) => ({ ...current, sentAt: event.target.value }))} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 font-normal" />
            </label>
            <label className="text-sm font-semibold text-slate-700">
              樣品狀態
              <select value={draft.status} onChange={(event) => setDraft((current) => ({ ...current, status: event.target.value as SampleRecordStatus }))} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 font-normal">
                {sampleRecordStatuses.map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
            <label className="text-sm font-semibold text-slate-700">
              下次追蹤日期
              <input type="date" value={draft.nextFollowUpDate} onChange={(event) => setDraft((current) => ({ ...current, nextFollowUpDate: event.target.value }))} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 font-normal" />
            </label>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-semibold text-slate-700">
              客戶回饋
              <textarea value={draft.customerFeedback} onChange={(event) => setDraft((current) => ({ ...current, customerFeedback: event.target.value }))} className="mt-2 min-h-24 w-full rounded-xl border border-slate-200 p-4 font-normal" placeholder="記錄試喝結果與回饋…" />
            </label>
            <label className="text-sm font-semibold text-slate-700">
              備註
              <textarea value={draft.note} onChange={(event) => setDraft((current) => ({ ...current, note: event.target.value }))} className="mt-2 min-h-24 w-full rounded-xl border border-slate-200 p-4 font-normal" placeholder="內部備註…" />
            </label>
          </div>

          <button
            type="button"
            onClick={save}
            disabled={saving || !canManage || !draft.customerId || !draft.sampleItems.length || !draft.sentByName.trim() || !inventoryItems.length || draft.sampleItems.some((sampleItem) => {
              const inventoryItem = inventoryItems.find((item) => item.id === sampleItem.sampleInventoryId);
              return !inventoryItem || sampleItem.quantity > inventoryItem.quantity;
            })}
            className="mt-5 w-full rounded-xl bg-emerald-700 py-3 text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            {saving ? "儲存中…" : draft.id ? "儲存樣品紀錄" : "建立送樣紀錄"}
          </button>
        </section>
        </div>
      )}

      {deleteTarget && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" onMouseDown={(event) => { if (event.target === event.currentTarget && !deleting) setDeleteTarget(null); }}>
          <section className="w-full max-w-md rounded-3xl border border-rose-100 bg-white p-6 shadow-2xl" onMouseDown={(event) => event.stopPropagation()}>
            <h3 className="text-lg font-black text-slate-900">確認刪除送樣紀錄？</h3>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              這會將此送樣紀錄標記為刪除。目前系統尚未實作自動扣庫存，因此刪除此紀錄不會調整樣品庫存數量。
            </p>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <button type="button" onClick={() => setDeleteTarget(null)} disabled={deleting} className="rounded-xl border border-slate-200 bg-white py-3 text-sm font-semibold text-slate-700 disabled:opacity-40">取消</button>
              <button type="button" onClick={remove} disabled={deleting} className="rounded-xl bg-rose-600 py-3 text-sm font-semibold text-white disabled:opacity-40">
                {deleting ? "刪除中..." : "確認刪除"}
              </button>
            </div>
          </section>
        </div>
      )}

      <section className="grid gap-4 xl:grid-cols-2">
        {records.map((record) => {
          const customer = customerMap.get(record.customerId);
          return (
            <article key={record.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-slate-900">{customer?.name ?? "未知廠商"}</h3>
                  <p className="mt-1 text-sm text-slate-500">送樣人：{record.sentByName || "未填寫"} · {record.sentAt ? formatDate(record.sentAt) : "尚未寄出"}</p>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusTone(record.status)}`}>{record.status}</span>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {(record.sampleItems.length ? record.sampleItems : record.sampleRequests.map((sampleName) => ({ sampleInventoryId: null, sampleName, category: null, quantity: 1, unit: null }))).map((sample) => (
                  <span key={sample.sampleInventoryId ?? sample.sampleName} className={`rounded-full border px-2.5 py-1 text-xs font-medium ${toneFor(sample.sampleName, inventoryItems)}`}>
                    {sample.sampleName} × {sample.quantity}{sample.unit ? ` ${sample.unit}` : ""}
                  </span>
                ))}
              </div>
              <div className="mt-4 grid gap-3 rounded-xl bg-slate-50 p-4 text-sm sm:grid-cols-2">
                <div><p className="text-xs text-slate-400">客戶回饋</p><p className="mt-1 text-slate-700">{record.customerFeedback || "尚無回饋"}</p></div>
                <div><p className="text-xs text-slate-400">下次追蹤</p><p className="mt-1 text-slate-700">{record.nextFollowUpDate ? formatDate(record.nextFollowUpDate) : "尚未安排"}</p></div>
              </div>
              {record.note && <p className="mt-3 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-500">備註：{record.note}</p>}
              {canManage && (
                <button type="button" onClick={() => { setDraft(toDraft(record)); setMessage(""); setError(""); setIsEditing(true); }} className="mt-4 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600">
                  編輯紀錄
                </button>
              )}
              {canManage && (
                <button type="button" onClick={() => setDeleteTarget(record)} className="mt-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-700">
                  刪除
                </button>
              )}
            </article>
          );
        })}
        {!records.length && <p className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500 xl:col-span-2">尚未建立送樣紀錄。</p>}
      </section>
    </div>
  );
}
