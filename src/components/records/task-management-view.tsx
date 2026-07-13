"use client";

import { useMemo, useState, useTransition } from "react";
import { deleteCustomerTaskAction, saveCustomerTaskAction } from "@/features/tasks/actions";
import type { CustomerRecord } from "@/features/records/types";
import type { CustomerTask } from "@/features/tasks/types";

type TaskDraft = {
  id?: string;
  version?: number;
  customerId: string;
  taskType: string;
  title: string;
  startDate: string;
  dueDate: string;
  status: string;
  note: string;
};

const defaultTaskTypes = ["寄樣品", "回覆報價", "安排拜訪", "追蹤試喝回饋", "補齊客戶資料"];
const defaultTaskStatuses = ["待處理", "進行中", "已完成", "延後"];

function createEmptyDraft(customerId = "", taskType = defaultTaskTypes[0], status = defaultTaskStatuses[0]): TaskDraft {
  return {
    customerId,
    taskType,
    title: taskType,
    startDate: "",
    dueDate: "",
    status,
    note: "",
  };
}

function toDraft(task: CustomerTask): TaskDraft {
  return {
    id: task.id,
    version: task.version,
    customerId: task.customerId,
    taskType: task.taskType,
    title: task.title,
    startDate: task.startDate ?? "",
    dueDate: task.dueDate ?? "",
    status: task.status,
    note: task.note ?? "",
  };
}

function formatDate(value: string | null) {
  if (!value) return "未設定";
  return new Intl.DateTimeFormat("zh-TW", { dateStyle: "medium", timeZone: "Asia/Taipei" }).format(new Date(`${value}T00:00:00`));
}

function isDoneStatus(status: string) {
  return status.includes("完成") || status.includes("撌脣");
}

function statusTone(status: string) {
  if (isDoneStatus(status)) return "bg-emerald-50 text-emerald-700";
  if (status.includes("進行") || status.includes("脰")) return "bg-sky-50 text-sky-700";
  if (status.includes("延後") || status.includes("嗅")) return "bg-slate-100 text-slate-600";
  return "bg-amber-50 text-amber-700";
}

export function TaskManagementView({
  customers,
  initialTasks,
  taskTypes,
  taskStatuses,
  canManage,
  onTasksChange,
  focusedCustomerId,
}: {
  customers: CustomerRecord[];
  initialTasks: CustomerTask[];
  taskTypes: string[];
  taskStatuses: string[];
  canManage: boolean;
  onTasksChange?: (tasks: CustomerTask[]) => void;
  focusedCustomerId?: string | null;
}) {
  const effectiveTaskTypes = taskTypes.length ? taskTypes : defaultTaskTypes;
  const effectiveTaskStatuses = taskStatuses.length ? taskStatuses : defaultTaskStatuses;
  const focusedCustomer = focusedCustomerId ? customers.find((customer) => customer.id === focusedCustomerId) : undefined;
  const selectableCustomers = focusedCustomer ? [focusedCustomer] : customers;
  const defaultCustomerId = focusedCustomerId ?? customers[0]?.id ?? "";
  const [tasks, setTasks] = useState(initialTasks);
  const [draft, setDraft] = useState<TaskDraft>(() => createEmptyDraft(defaultCustomerId, effectiveTaskTypes[0], effectiveTaskStatuses[0]));
  const [isEditing, setIsEditing] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]> | undefined>();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [customerFilter, setCustomerFilter] = useState("all");
  const [deleteTarget, setDeleteTarget] = useState<CustomerTask | null>(null);
  const [isPending, startTransition] = useTransition();

  const customerMap = useMemo(() => new Map(customers.map((customer) => [customer.id, customer])), [customers]);
  const visibleTasks = useMemo(() => tasks.filter((task) => {
    const customer = customerMap.get(task.customerId);
    const keyword = query.trim().toLowerCase();
    const matchesFocusedCustomer = !focusedCustomerId || task.customerId === focusedCustomerId;
    const matchesCustomer = focusedCustomerId || customerFilter === "all" || task.customerId === customerFilter;
    const matchesStatus = statusFilter === "all" || task.status === statusFilter;
    const matchesQuery = !keyword
      || task.title.toLowerCase().includes(keyword)
      || task.taskType.toLowerCase().includes(keyword)
      || task.note?.toLowerCase().includes(keyword)
      || customer?.name.toLowerCase().includes(keyword)
      || customer?.contactName.toLowerCase().includes(keyword);

    return matchesFocusedCustomer && matchesCustomer && matchesStatus && matchesQuery;
  }), [customerFilter, customerMap, focusedCustomerId, query, statusFilter, tasks]);
  const grouped = useMemo(() => ({
    active: visibleTasks.filter((task) => !isDoneStatus(task.status)),
    done: visibleTasks.filter((task) => isDoneStatus(task.status)),
  }), [visibleTasks]);

  const updateTasks = (nextTasks: CustomerTask[]) => {
    const sorted = [...nextTasks].sort((a, b) => (a.dueDate ?? "9999-12-31").localeCompare(b.dueDate ?? "9999-12-31") || b.updatedAt.localeCompare(a.updatedAt));
    setTasks(sorted);
    onTasksChange?.(sorted);
  };

  const reset = () => {
    setDraft(createEmptyDraft(defaultCustomerId, effectiveTaskTypes[0], effectiveTaskStatuses[0]));
    setIsEditing(false);
    setFieldErrors(undefined);
    setError("");
  };

  const openCreate = () => {
    setDraft(createEmptyDraft(defaultCustomerId, effectiveTaskTypes[0], effectiveTaskStatuses[0]));
    setIsEditing(true);
    setMessage("");
    setError("");
    setFieldErrors(undefined);
  };

  const openEdit = (task: CustomerTask) => {
    setDraft(toDraft(task));
    setIsEditing(true);
    setMessage("");
    setError("");
    setFieldErrors(undefined);
  };

  const save = () => {
    if (!canManage || isPending) return;
    setMessage("");
    setError("");
    setFieldErrors(undefined);

    startTransition(async () => {
      const result = await saveCustomerTaskAction(draft);
      if (!result.ok) {
        setError(result.message);
        setFieldErrors(result.fieldErrors);
        return;
      }

      updateTasks([result.task, ...tasks.filter((task) => task.id !== result.task.id)]);
      setMessage(result.message || "任務已儲存。");
      setDraft(toDraft(result.task));
      setIsEditing(false);
    });
  };

  const confirmDelete = () => {
    if (!deleteTarget || !canManage || isPending) return;

    startTransition(async () => {
      const result = await deleteCustomerTaskAction(deleteTarget.id);
      if (!result.ok) {
        setError(result.message);
        setDeleteTarget(null);
        return;
      }

      updateTasks(tasks.filter((current) => current.id !== deleteTarget.id));
      if (draft.id === deleteTarget.id) reset();
      setMessage(result.message || "任務已刪除。");
      setDeleteTarget(null);
    });
  };

  const taskBeingEdited = draft.id ? tasks.find((task) => task.id === draft.id) : undefined;

  return (
    <section className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-semibold text-slate-900">任務管理</h2>
            <p className="mt-1 text-sm text-slate-500">
              {focusedCustomer ? "以下只顯示此廠家的任務，新增任務會自動綁定此廠家的 UUID。" : "可查看全部廠家的任務，並依廠家、狀態或關鍵字篩選。"}
            </p>
          </div>
          <button
            type="button"
            disabled={!canManage || !selectableCustomers.length}
            onClick={openCreate}
            className="rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-45"
          >
            ＋ 新增任務
          </button>
        </div>

        {!canManage && <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-700">目前帳號只能查看任務，沒有新增、編輯或刪除權限。</p>}
        {!customers.length && <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-700">尚未建立廠家資料，需先建立廠家才能新增任務。</p>}
        {focusedCustomer && (
          <div className="mt-4 rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            <span className="font-bold">目前廠家：</span>{focusedCustomer.name}
            <span className="ml-2 text-emerald-700">系統以 UUID 綁定，不會因同名廠家混淆。</span>
          </div>
        )}
        {!focusedCustomer && (
          <div className="mt-5 grid gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 md:grid-cols-[1fr_180px_220px]">
            <label className="text-xs font-bold text-slate-500">
              關鍵字
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="搜尋任務、類型、廠家..."
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-normal text-slate-700 outline-none focus:border-emerald-500"
              />
            </label>
            <label className="text-xs font-bold text-slate-500">
              任務狀態
              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-normal text-slate-700 outline-none focus:border-emerald-500"
              >
                <option value="all">全部狀態</option>
                {effectiveTaskStatuses.map((status) => <option key={status} value={status}>{status}</option>)}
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
      </div>

      {isEditing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" onMouseDown={(event) => { if (event.target === event.currentTarget && !isPending) reset(); }}>
          <section className="flex h-[760px] max-h-[calc(100vh-1rem)] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-[#d8c9a9] bg-[#fffdf8] shadow-2xl" onMouseDown={(event) => event.stopPropagation()}>
            <header className="flex shrink-0 items-center justify-between gap-4 border-b border-[#e0ddd5] bg-[#f6f1e8] px-6 py-5 [&>button:first-child]:invisible">
              <button type="button" onClick={reset} disabled={isPending} className="text-sm font-medium text-slate-500 hover:text-slate-900 disabled:opacity-40">取消</button>
              <div className="text-center">
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#987541]">Task</p>
                <h3 className="mt-1 text-xl font-black text-[#173f35]">{draft.id ? "編輯任務" : "新增任務"}</h3>
              </div>
              {taskBeingEdited ? (
                <button
                  type="button"
                  onClick={() => setDeleteTarget(taskBeingEdited)}
                  disabled={!canManage || isPending}
                  className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-700 disabled:opacity-40"
                >
                  刪除
                </button>
              ) : (
                <span className="w-14" />
              )}
            </header>

            <div className="min-h-0 flex-1 overflow-y-auto p-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="text-sm font-semibold text-slate-700">
                  對應廠家 *
                  <select
                    value={draft.customerId}
                    disabled={Boolean(focusedCustomer)}
                    onChange={(event) => setDraft((current) => ({ ...current, customerId: event.target.value }))}
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 font-normal outline-none disabled:bg-slate-100 disabled:text-slate-500"
                  >
                    {selectableCustomers.map((customer) => <option key={customer.id} value={customer.id}>{customer.name}</option>)}
                  </select>
                  {focusedCustomer && <span className="mt-1 block text-xs font-normal text-slate-500">從廠家頁進入時，任務會固定綁定此廠家。</span>}
                  {fieldErrors?.customerId?.[0] && <span className="mt-1 block text-xs text-rose-700">{fieldErrors.customerId[0]}</span>}
                </label>
                <label className="text-sm font-semibold text-slate-700">
                  任務類型 *
                  <select
                    value={draft.taskType}
                    onChange={(event) => setDraft((current) => ({ ...current, taskType: event.target.value, title: current.title === current.taskType ? event.target.value : current.title }))}
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 font-normal outline-none"
                  >
                    {effectiveTaskTypes.map((type) => <option key={type}>{type}</option>)}
                  </select>
                  {fieldErrors?.taskType?.[0] && <span className="mt-1 block text-xs text-rose-700">{fieldErrors.taskType[0]}</span>}
                </label>
                <label className="text-sm font-semibold text-slate-700">
                  任務標題
                  <input value={draft.title} onChange={(event) => setDraft((current) => ({ ...current, title: event.target.value }))} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 font-normal outline-none" placeholder="未填寫時會使用任務類型" />
                </label>
                <label className="text-sm font-semibold text-slate-700">
                  任務狀態 *
                  <select value={draft.status} onChange={(event) => setDraft((current) => ({ ...current, status: event.target.value }))} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 font-normal outline-none">
                    {effectiveTaskStatuses.map((status) => <option key={status}>{status}</option>)}
                  </select>
                  {fieldErrors?.status?.[0] && <span className="mt-1 block text-xs text-rose-700">{fieldErrors.status[0]}</span>}
                </label>
                <label className="text-sm font-semibold text-slate-700">
                  執行日期
                  <input type="date" value={draft.startDate} onChange={(event) => setDraft((current) => ({ ...current, startDate: event.target.value }))} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 font-normal outline-none" />
                </label>
                <label className="text-sm font-semibold text-slate-700">
                  截止日期
                  <input type="date" value={draft.dueDate} onChange={(event) => setDraft((current) => ({ ...current, dueDate: event.target.value }))} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 font-normal outline-none" />
                  {fieldErrors?.dueDate?.[0] && <span className="mt-1 block text-xs text-rose-700">{fieldErrors.dueDate[0]}</span>}
                </label>
                <label className="text-sm font-semibold text-slate-700 sm:col-span-2">
                  備註
                  <textarea value={draft.note} onChange={(event) => setDraft((current) => ({ ...current, note: event.target.value }))} className="mt-2 min-h-32 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 font-normal outline-none" />
                </label>
              </div>
            </div>

            <footer className="grid shrink-0 grid-cols-2 gap-3 border-t border-[#e0ddd5] bg-[#fffdf8] p-6">
              <button type="button" onClick={reset} disabled={isPending} className="rounded-xl border border-slate-200 bg-white py-3 text-sm font-semibold text-slate-700 disabled:opacity-40">取消</button>
              <button type="button" disabled={!canManage || isPending || !draft.customerId || !draft.taskType} onClick={save} className="rounded-xl bg-emerald-700 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-45">
                {isPending ? "儲存中..." : "儲存任務"}
              </button>
            </footer>
          </section>
        </div>
      )}

      {deleteTarget && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" onMouseDown={(event) => { if (event.target === event.currentTarget && !isPending) setDeleteTarget(null); }}>
          <section className="w-full max-w-md rounded-3xl border border-rose-100 bg-white p-6 shadow-2xl" onMouseDown={(event) => event.stopPropagation()}>
            <h3 className="text-lg font-black text-slate-900">確認刪除任務？</h3>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              這會將「{deleteTarget.title}」標記為刪除。任務刪除不會影響廠家資料、報價單或樣品庫存數量。
            </p>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <button type="button" onClick={() => setDeleteTarget(null)} disabled={isPending} className="rounded-xl border border-slate-200 bg-white py-3 text-sm font-semibold text-slate-700 disabled:opacity-40">取消</button>
              <button type="button" onClick={confirmDelete} disabled={isPending} className="rounded-xl bg-rose-600 py-3 text-sm font-semibold text-white disabled:opacity-40">
                {isPending ? "刪除中..." : "確認刪除"}
              </button>
            </div>
          </section>
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)]">
        <TaskList title="待處理 / 進行中" tasks={grouped.active} customerMap={customerMap} canManage={canManage} onEdit={openEdit} onDelete={setDeleteTarget} />
        <TaskList title="已完成" tasks={grouped.done} customerMap={customerMap} canManage={canManage} onEdit={openEdit} onDelete={setDeleteTarget} />
      </div>
    </section>
  );
}

function TaskList({
  title,
  tasks,
  customerMap,
  canManage,
  onEdit,
  onDelete,
}: {
  title: string;
  tasks: CustomerTask[];
  customerMap: Map<string, CustomerRecord>;
  canManage: boolean;
  onEdit: (task: CustomerTask) => void;
  onDelete: (task: CustomerTask) => void;
}) {
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-100 px-5 py-4">
        <h3 className="font-semibold text-slate-900">{title}</h3>
        <p className="mt-1 text-xs text-slate-500">{tasks.length} 筆任務</p>
      </div>
      <div className="divide-y divide-slate-100">
        {tasks.map((task) => {
          const customer = customerMap.get(task.customerId);
          const complete = isDoneStatus(task.status);
          return (
            <article key={task.id} className="flex gap-4 p-5">
              <span className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border text-xs ${complete ? "border-emerald-500 bg-emerald-500 text-white" : "border-slate-300 text-transparent"}`}>✓</span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className={`font-medium ${complete ? "text-slate-400 line-through" : "text-slate-900"}`}>{task.title}</h4>
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusTone(task.status)}`}>{task.status}</span>
                </div>
                <p className="mt-1 text-sm text-slate-500">{customer?.name ?? "未知廠家"} · {task.taskType}</p>
                <p className="mt-1 text-xs text-slate-400">執行 {formatDate(task.startDate)} · 截止 {formatDate(task.dueDate)}</p>
                {task.note && <p className="mt-2 text-sm text-slate-500">備註：{task.note}</p>}
                {canManage && (
                  <div className="mt-3 flex gap-2">
                    <button type="button" onClick={() => onEdit(task)} className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">編輯</button>
                    <button type="button" onClick={() => onDelete(task)} className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700">刪除</button>
                  </div>
                )}
              </div>
            </article>
          );
        })}
        {!tasks.length && <p className="px-5 py-10 text-center text-sm text-slate-400">目前沒有任務。</p>}
      </div>
    </section>
  );
}
