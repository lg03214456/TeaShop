"use client";

import { useMemo, useState } from "react";
import {
  deleteSampleInventoryItemAction,
  saveSampleInventoryItemAction,
} from "@/features/inventory/actions";
import type { SampleInventoryItem } from "@/features/inventory/types";

const categories = ["茶葉", "茶包", "調味茶", "特殊OEM/其他", "其他"];
const units = ["包", "盒", "袋", "罐", "箱", "kg", "g", "份"];

type InventoryDraft = {
  id?: string;
  version?: number;
  sampleName: string;
  category: string;
  quantity: string;
  unit: string;
  storageLocation: string;
  note: string;
};

const emptyDraft: InventoryDraft = {
  sampleName: "",
  category: "茶葉",
  quantity: "0",
  unit: "包",
  storageLocation: "",
  note: "",
};

function toDraft(item: SampleInventoryItem): InventoryDraft {
  return {
    id: item.id,
    version: item.version,
    sampleName: item.sampleName,
    category: item.category,
    quantity: String(item.quantity),
    unit: item.unit,
    storageLocation: item.storageLocation ?? "",
    note: item.note ?? "",
  };
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("zh-TW", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(value));
}

export function SampleInventoryView({
  initialItems,
  canManage,
  onItemsChange,
}: {
  initialItems: SampleInventoryItem[];
  canManage: boolean;
  onItemsChange?: (items: SampleInventoryItem[]) => void;
}) {
  const [items, setItems] = useState(initialItems);
  const [draft, setDraft] = useState<InventoryDraft>(emptyDraft);
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SampleInventoryItem | null>(null);
  const [deleteError, setDeleteError] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const groupedItems = useMemo(() => {
    const groups = new Map<string, SampleInventoryItem[]>();
    for (const item of items) {
      groups.set(item.category, [...(groups.get(item.category) ?? []), item]);
    }
    return [...groups.entries()];
  }, [items]);

  const updateItems = (nextItems: SampleInventoryItem[]) => {
    setItems(nextItems);
    onItemsChange?.(nextItems);
  };

  const resetForm = () => {
    setDraft(emptyDraft);
    setIsEditing(false);
    setError("");
  };

  const save = async () => {
    if (saving || !canManage) return;
    setSaving(true);
    setError("");
    setMessage("");

    const result = await saveSampleInventoryItemAction({
      ...draft,
      quantity: draft.quantity,
    });

    setSaving(false);

    if (!result.ok) {
      setDeleteError(result.message);
      setDeleteTarget(null);
      return;
    }

    const nextItems = [
      result.item,
      ...items.filter((item) => item.id !== result.item.id),
    ].sort((a, b) => `${a.category}${a.sampleName}`.localeCompare(`${b.category}${b.sampleName}`, "zh-Hant"));

    updateItems(nextItems);
    setMessage(isEditing ? "樣品庫存已更新。" : "樣品已新增。");
    resetForm();
  };

  const remove = async (item: SampleInventoryItem) => {
    if (deletingId || !canManage) return;

    setDeletingId(item.id);
    setError("");
    setMessage("");
    const result = await deleteSampleInventoryItemAction(item.id);
    setDeletingId(null);

    if (!result.ok) {
      setError(result.message);
      return;
    }

    updateItems(items.filter((current) => current.id !== item.id));
    if (draft.id === item.id) resetForm();
    setMessage("樣品已刪除。");
    setDeleteTarget(null);
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">樣品庫存盤點</h2>
            <p className="mt-1 text-sm text-slate-500">
              可新增樣品、調整現有庫存，也可在編輯時刪除不再使用的項目。
            </p>
          </div>
          <button
            type="button"
            disabled={!canManage}
            onClick={() => {
              setDraft(emptyDraft);
              setIsEditing(true);
              setMessage("");
              setError("");
            }}
            className="rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm disabled:cursor-not-allowed disabled:opacity-45"
          >
            ＋ 新增樣品
          </button>
        </div>

        {!canManage && (
          <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-700">
            目前帳號是唯讀模式，待權限驗證時再開放新增、編輯與刪除。
          </p>
        )}

        {message && <p className="mt-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{message}</p>}
        {error && <p className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
      </section>

      {isEditing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving && !deletingId) resetForm(); }}>
        <section className="h-[720px] max-h-[calc(100vh-1rem)] w-full max-w-5xl overflow-y-auto rounded-3xl border border-[#d8c9a9] bg-[#fffdf8] p-6 shadow-2xl" onMouseDown={(event) => event.stopPropagation()}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-semibold text-slate-900">{draft.id ? "編輯樣品庫存" : "新增樣品庫存"}</h3>
              <p className="mt-1 text-sm text-slate-500">庫存數量可直接輸入目前實際盤點數。</p>
            </div>
            {draft.id && (
              <button
                type="button"
                disabled={!canManage || deletingId === draft.id}
                onClick={() => {
                  const item = items.find((current) => current.id === draft.id);
                  if (item) setDeleteTarget(item);
                }}
                className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-700 disabled:opacity-45"
              >
                {deletingId === draft.id ? "刪除中…" : "刪除"}
              </button>
            )}
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <label className="text-sm font-semibold text-slate-700">
              樣品名稱 *
              <input
                value={draft.sampleName}
                onChange={(event) => setDraft((current) => ({ ...current, sampleName: event.target.value }))}
                className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 font-normal outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
                placeholder="例如：錫蘭300"
              />
            </label>
            <label className="text-sm font-semibold text-slate-700">
              樣品類別 *
              <select
                value={draft.category}
                onChange={(event) => setDraft((current) => ({ ...current, category: event.target.value }))}
                className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 font-normal outline-none"
              >
                {categories.map((category) => <option key={category}>{category}</option>)}
              </select>
            </label>
            <label className="text-sm font-semibold text-slate-700">
              現有庫存 *
              <input
                type="number"
                min="0"
                step="1"
                value={draft.quantity}
                onChange={(event) => setDraft((current) => ({ ...current, quantity: event.target.value }))}
                className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 font-normal outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
              />
            </label>
            <label className="text-sm font-semibold text-slate-700">
              單位 *
              <select
                value={draft.unit}
                onChange={(event) => setDraft((current) => ({ ...current, unit: event.target.value }))}
                className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 font-normal outline-none"
              >
                {units.map((unit) => <option key={unit}>{unit}</option>)}
              </select>
            </label>
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <label className="text-sm font-semibold text-slate-700">
              存放位置
              <input
                value={draft.storageLocation}
                onChange={(event) => setDraft((current) => ({ ...current, storageLocation: event.target.value }))}
                className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 font-normal outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
                placeholder="例如：A架、冷藏櫃"
              />
            </label>
            <label className="text-sm font-semibold text-slate-700">
              備註
              <input
                value={draft.note}
                onChange={(event) => setDraft((current) => ({ ...current, note: event.target.value }))}
                className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 font-normal outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
                placeholder="例如：庫存偏低、客製樣品"
              />
            </label>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <button type="button" onClick={resetForm} className="rounded-xl border border-slate-200 bg-white py-3 text-sm font-semibold text-slate-700">
              取消
            </button>
            <button
              type="button"
              disabled={!canManage || saving || !draft.sampleName.trim()}
              onClick={() => void save()}
              className="rounded-xl bg-emerald-700 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-45"
            >
              {saving ? "儲存中…" : "儲存"}
            </button>
          </div>
        </section>
        </div>
      )}

      {deleteTarget && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" onMouseDown={(event) => { if (event.target === event.currentTarget && !deletingId) setDeleteTarget(null); }}>
          <section className="w-full max-w-md rounded-3xl border border-rose-100 bg-white p-6 shadow-2xl" onMouseDown={(event) => event.stopPropagation()}>
            <h3 className="text-lg font-black text-slate-900">確認刪除樣品庫存？</h3>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              這會將「{deleteTarget.sampleName}」標記為刪除。若此樣品已被送樣紀錄使用，系統會阻擋刪除，避免歷史紀錄失去對應樣品。
            </p>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <button type="button" onClick={() => setDeleteTarget(null)} disabled={Boolean(deletingId)} className="rounded-xl border border-slate-200 bg-white py-3 text-sm font-semibold text-slate-700 disabled:opacity-40">取消</button>
              <button type="button" onClick={() => void remove(deleteTarget)} disabled={Boolean(deletingId)} className="rounded-xl bg-rose-600 py-3 text-sm font-semibold text-white disabled:opacity-40">
                {deletingId ? "刪除中..." : "確認刪除"}
              </button>
            </div>
          </section>
        </div>
      )}

      {deleteError && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" onMouseDown={(event) => { if (event.target === event.currentTarget) setDeleteError(""); }}>
          <section className="w-full max-w-md rounded-3xl border border-amber-100 bg-white p-6 shadow-2xl" onMouseDown={(event) => event.stopPropagation()}>
            <h3 className="text-lg font-black text-slate-900">無法刪除樣品庫存</h3>
            <p className="mt-3 text-sm leading-6 text-slate-600">{deleteError}</p>
            <button type="button" onClick={() => setDeleteError("")} className="mt-5 w-full rounded-xl bg-emerald-700 py-3 text-sm font-semibold text-white">我知道了</button>
          </section>
        </div>
      )}

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-4xl text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-5 py-3">樣品名稱</th>
                <th className="px-5 py-3">類別</th>
                <th className="px-5 py-3">現有庫存</th>
                <th className="px-5 py-3">單位</th>
                <th className="px-5 py-3">存放位置</th>
                <th className="px-5 py-3">最後更新</th>
                <th className="px-5 py-3">備註</th>
                <th className="px-5 py-3 text-right">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((item) => (
                <tr key={item.id}>
                  <td className="px-5 py-4 font-medium text-slate-800">{item.sampleName}</td>
                  <td className="px-5 py-4 text-slate-500">{item.category}</td>
                  <td className="px-5 py-4">
                    <span className={item.quantity <= 5 ? "font-semibold text-rose-600" : "font-semibold text-emerald-700"}>
                      {item.quantity}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-slate-500">{item.unit}</td>
                  <td className="px-5 py-4 text-slate-500">{item.storageLocation || "—"}</td>
                  <td className="px-5 py-4 text-slate-500">{formatDate(item.updatedAt)}</td>
                  <td className="px-5 py-4 text-slate-500">{item.note || "—"}</td>
                  <td className="space-x-2 px-5 py-4 text-right">
                    <button
                      type="button"
                      disabled={!canManage}
                      onClick={() => {
                        setDraft(toDraft(item));
                        setIsEditing(true);
                        setMessage("");
                        setError("");
                      }}
                      className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      編輯
                    </button>
                    <button
                      type="button"
                      disabled={!canManage}
                      onClick={() => setDeleteTarget(item)}
                      className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      刪除
                    </button>
                  </td>
                </tr>
              ))}
              {!items.length && (
                <tr>
                  <td colSpan={8} className="px-5 py-12 text-center text-sm text-slate-400">
                    尚未建立樣品庫存，請先新增第一筆樣品。
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {!!groupedItems.length && (
        <section className="grid gap-4 xl:grid-cols-2">
          {groupedItems.map(([category, rows]) => (
            <article key={category} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-slate-900">{category}</h3>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">{rows.length} 項</span>
              </div>
              <div className="mt-4 space-y-2">
                {rows.map((item) => (
                  <div key={item.id} className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 text-sm">
                    <span className="font-medium text-slate-700">{item.sampleName}</span>
                    <span className={item.quantity <= 5 ? "font-bold text-rose-600" : "font-bold text-emerald-700"}>
                      {item.quantity} {item.unit}
                    </span>
                  </div>
                ))}
              </div>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
