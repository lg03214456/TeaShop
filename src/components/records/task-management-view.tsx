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

function statusTone(status: string) {
  if (status === "已完成") return "bg-emerald-50 text-emerald-700";
  if (status === "進行中") return "bg-sky-50 text-sky-700";
  if (status === "延後") return "bg-slate-100 text-slate-600";
  return "bg-amber-50 text-amber-700";
}

export function TaskManagementView({
  customers,
  initialTasks,
  taskTypes,
  taskStatuses,
  canManage,
  onTasksChange,
}: {
  customers: CustomerRecord[];
  initialTasks: CustomerTask[];
  taskTypes: string[];
  taskStatuses: string[];
  canManage: boolean;
  onTasksChange?: (tasks: CustomerTask[]) => void;
}) {
  const effectiveTaskTypes = taskTypes.length ? taskTypes : defaultTaskTypes;
  const effectiveTaskStatuses = taskStatuses.length ? taskStatuses : defaultTaskStatuses;
  const [tasks, setTasks] = useState(initialTasks);
  const [draft, setDraft] = useState<TaskDraft>(() => createEmptyDraft(customers[0]?.id ?? "", effectiveTaskTypes[0], effectiveTaskStatuses[0]));
  const [isEditing, setIsEditing] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]> | undefined>();
  const [isPending, startTransition] = useTransition();

  const customerMap = useMemo(() => new Map(customers.map((customer) => [customer.id, customer])), [customers]);
  const grouped = useMemo(() => {
    const active = tasks.filter((task) => task.status !== "已完成");
    const done = tasks.filter((task) => task.status === "已完成");
    return { active, done };
  }, [tasks]);

  const updateTasks = (nextTasks: CustomerTask[]) => {
    const sorted = [...nextTasks].sort((a, b) => (a.dueDate ?? "9999-12-31").localeCompare(b.dueDate ?? "9999-12-31") || b.updatedAt.localeCompare(a.updatedAt));
    setTasks(sorted);
    onTasksChange?.(sorted);
  };

  const reset = () => {
    setDraft(createEmptyDraft(customers[0]?.id ?? "", effectiveTaskTypes[0], effectiveTaskStatuses[0]));
    setIsEditing(false);
    setFieldErrors(undefined);
    setError("");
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
      setMessage(result.message);
      setDraft(toDraft(result.task));
      setIsEditing(true);
    });
  };

  const remove = (task: CustomerTask) => {
    if (!canManage || isPending) return;
    const confirmed = window.confirm(`確定刪除任務「${task.title}」？`);
    if (!confirmed) return;

    startTransition(async () => {
      const result = await deleteCustomerTaskAction(task.id);
      if (!result.ok) {
        setError(result.message);
        return;
      }

      updateTasks(tasks.filter((current) => current.id !== task.id));
      if (draft.id === task.id) reset();
      setMessage(result.message);
    });
  };

  return (
    <section className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-semibold text-slate-900">任務管理</h2>
            <p className="mt-1 text-sm text-slate-500">任務會寫入 Supabase，任務類型與狀態來自後台「系統選項」。</p>
          </div>
          <button
            type="button"
            disabled={!canManage}
            onClick={() => {
              setDraft(createEmptyDraft(customers[0]?.id ?? "", effectiveTaskTypes[0], effectiveTaskStatuses[0]));
              setIsEditing(true);
              setMessage("");
              setError("");
              setFieldErrors(undefined);
            }}
            className="rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-45"
          >
            ＋ 新增任務
          </button>
        </div>
        {!canManage && <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-700">目前角色只有查看權限，不能新增、編輯或刪除任務。</p>}
        {message && <p className="mt-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{message}</p>}
        {error && <p className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
      </div>

      {isEditing && (
        <div className="rounded-2xl border border-emerald-100 bg-emerald-50/40 p-5 shadow-sm">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-semibold text-slate-700">
              對應廠商 *
              <select value={draft.customerId} onChange={(event) => setDraft((current) => ({ ...current, customerId: event.target.value }))} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 font-normal outline-none">
                {customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.name}</option>)}
              </select>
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
              <input value={draft.title} onChange={(event) => setDraft((current) => ({ ...current, title: event.target.value }))} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 font-normal outline-none" placeholder="未填時會使用任務類型" />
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
              <textarea value={draft.note} onChange={(event) => setDraft((current) => ({ ...current, note: event.target.value }))} className="mt-2 min-h-24 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 font-normal outline-none" />
            </label>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <button type="button" onClick={reset} className="rounded-xl border border-slate-200 bg-white py-3 text-sm font-semibold text-slate-700">取消</button>
            <button type="button" disabled={!canManage || isPending || !draft.customerId || !draft.taskType} onClick={save} className="rounded-xl bg-emerald-700 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-45">
              {isPending ? "儲存中..." : "儲存任務"}
            </button>
          </div>
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)]">
        <TaskList title="待處理 / 進行中" tasks={grouped.active} customerMap={customerMap} canManage={canManage} onEdit={(task) => { setDraft(toDraft(task)); setIsEditing(true); setMessage(""); setError(""); }} onDelete={remove} />
        <TaskList title="已完成" tasks={grouped.done} customerMap={customerMap} canManage={canManage} onEdit={(task) => { setDraft(toDraft(task)); setIsEditing(true); setMessage(""); setError(""); }} onDelete={remove} />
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
          const complete = task.status === "已完成";
          return (
            <article key={task.id} className="flex gap-4 p-5">
              <span className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border text-xs ${complete ? "border-emerald-500 bg-emerald-500 text-white" : "border-slate-300 text-transparent"}`}>✓</span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className={`font-medium ${complete ? "text-slate-400 line-through" : "text-slate-900"}`}>{task.title}</h4>
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusTone(task.status)}`}>{task.status}</span>
                </div>
                <p className="mt-1 text-sm text-slate-500">{customer?.name ?? "未知廠商"} · {task.taskType}</p>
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
