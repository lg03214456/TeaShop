"use client";

import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import { QuotationManagementView } from "@/components/records/quotation-management-view";
import { SampleManagementView } from "@/components/records/sample-management-view";
import { SampleInventoryView } from "@/components/records/sample-inventory-view";
import { TaskManagementView } from "@/components/records/task-management-view";
import { roleLabels, useAccessControl } from "@/features/auth/access-control";
import { signOutAction } from "@/features/auth/actions";
import type { RoleCode, RolePreviewOption } from "@/features/auth/types";
import type { SampleInventoryItem } from "@/features/inventory/types";
import type { Quotation } from "@/features/quotes/types";
import { createQuickCustomerAction, deleteCustomerAction } from "@/features/records/actions";
import type { SampleRecord } from "@/features/samples/types";
import { optionLabels } from "@/features/settings/helpers";
import type { SystemOption } from "@/features/settings/types";
import type { CustomerTask } from "@/features/tasks/types";
import {
  customers,
  inventory,
  tasks,
  type Customer,
} from "@/features/records/mock-data";
import { developmentStatuses, type CustomerGrade, type DevelopmentStatus, type OperationMode, type CustomerRecord } from "@/features/records/types";

type View = "dashboard" | "customers" | "samples" | "inventory" | "quotes" | "tasks";
type CustomerDetailTab = "detail" | "development" | "quotes" | "strategy" | "tasks";
type CustomerEditModule = "basic" | "development" | "business" | "strategy";

const navigation: Array<{ id: View; label: string; icon: string }> = [
  { id: "dashboard", label: "儀表板", icon: "📊" },
  { id: "customers", label: "廠家管理", icon: "🏪" },
  { id: "samples", label: "樣品管理", icon: "🍃" },
  { id: "inventory", label: "樣品庫存", icon: "📦" },
  { id: "quotes", label: "報價單", icon: "🧾" },
  { id: "tasks", label: "任務管理", icon: "✓" },
];

const statusTone: Record<string, string> = {
  新名單: "bg-sky-50 text-sky-700 ring-sky-600/20",
  已建立聯絡: "bg-violet-50 text-violet-700 ring-violet-600/20",
  寄樣試用中: "bg-amber-50 text-amber-700 ring-amber-600/20",
  報價談判中: "bg-orange-50 text-orange-700 ring-orange-600/20",
  已成交: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  議價中: "bg-orange-50 text-orange-700 ring-orange-600/20",
  待回覆: "bg-amber-50 text-amber-700 ring-amber-600/20",
};

const adminRegions = ["台北", "新北", "桃園", "新竹", "苗栗", "台中", "彰化", "南投", "雲林", "嘉義", "台南", "高雄", "屏東", "宜蘭", "花蓮", "台東", "其他"];

const adminSampleGroups = [
  { label: "茶葉", tone: "border-emerald-200 bg-emerald-50 text-emerald-800", items: ["錫蘭300", "阿薩姆180", "阿薩姆200"] },
  { label: "茶包", tone: "border-amber-200 bg-amber-50 text-amber-900", items: ["錫蘭", "阿薩姆", "大麥越南", "咖啡紅越南", "大麥印尼", "復刻印尼"] },
  { label: "調味茶", tone: "border-pink-200 bg-pink-50 text-pink-800", items: ["P", "L", "E"] },
] as const;

const dynamicAdminSampleGroupLabels = new Set(["茶葉", "茶包"]);
const createAdminSampleOptionState = () => Object.fromEntries(adminSampleGroups.map((group) => [group.label, [...group.items]]));
const adminInputClass = "w-full rounded-xl border border-[#d8c9a9] bg-[#fffdf8] px-4 py-3 text-sm text-[#35332e] outline-none transition focus:border-[#286533] focus:ring-4 focus:ring-[#286533]/10";
const adminCustomerTypes = ["早餐店", "飲料店", "咖啡廳", "餐廳", "飯店", "食品工廠", "食品原料商", "經銷商", "烘焙原料商", "倉庫", "南北貨", "貿易商", "其他"];
const adminCustomerSources = ["陌生開發", "展覽", "介紹", "官網", "社群", "既有客戶轉介", "其他"];
const adminCustomerGrades: CustomerGrade[] = ["A", "B", "C"];
const adminOperationModes: OperationMode[] = ["直營", "加盟", "合作", "混合"];
const adminSupplierOptions = ["裕展", "T世家", "桔揚", "東爵", "大中和", "天仁", "明芳", "立頓"];
const adminTeaOptions = ["阿薩姆", "錫蘭", "伯爵", "麥香", "咖啡"];
const customerDetailTabs: Array<{ id: CustomerDetailTab; label: string }> = [
  { id: "detail", label: "詳細資料" },
  { id: "development", label: "開發資訊" },
  { id: "quotes", label: "報價單" },
  { id: "strategy", label: "策略思考" },
  { id: "tasks", label: "任務" },
];
const customerEditModules: Array<{ id: CustomerEditModule; label: string; description: string }> = [
  { id: "basic", label: "基本資料", description: "廠名、聯絡、樣品需求" },
  { id: "development", label: "開發資訊", description: "狀態、等級、追蹤日" },
  { id: "business", label: "商業價值", description: "茶商、用量、OEM/配送" },
  { id: "strategy", label: "策略思考", description: "痛點、策略、備註" },
];

function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${
        statusTone[status] ?? "bg-slate-100 text-slate-600 ring-slate-500/20"
      }`}
    >
      {status}
    </span>
  );
}

function sampleBadgeClass(sample: string) {
  if (["錫蘭300", "阿薩姆180", "阿薩姆200"].some((keyword) => sample.includes(keyword))) return "bg-emerald-100 text-emerald-800";
  if (["錫蘭", "阿薩姆", "大麥", "咖啡紅", "復刻"].some((keyword) => sample.includes(keyword))) return "bg-indigo-100 text-indigo-700";
  if (["P", "L", "E"].includes(sample)) return "bg-pink-100 text-pink-700";
  return "bg-purple-100 text-purple-700";
}

function gradeBadgeClass(grade: string) {
  if (grade === "A") return "bg-amber-100 text-amber-800 ring-amber-300";
  if (grade === "B") return "bg-stone-100 text-stone-700 ring-stone-200";
  return "bg-slate-100 text-slate-600 ring-slate-200";
}

function DetailField({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="rounded-xl border border-[#e0ddd5] bg-[#fbfaf7] px-4 py-3">
      <p className="text-xs font-bold uppercase tracking-wide text-[#888780]">{label}</p>
      <p className="mt-2 min-h-5 break-words text-sm font-semibold text-[#1e1e1e]">{value || "—"}</p>
    </div>
  );
}

function DashboardView({ customers, onSelect }: { customers: Customer[]; onSelect: (customer: Customer) => void }) {
  const now = new Date();
  const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const newThisMonth = customers.filter((item) => item.createdAt.startsWith(currentMonth));
  const followUpCustomers = customers.filter((item) => item.nextFollow && item.status !== "已成交");
  const sampleCustomers = customers.filter((item) => ["待送樣", "寄樣試用中"].includes(item.status));
  const quoteCustomers = customers.filter((item) => ["待報價", "報價談判中"].includes(item.status));
  const wonThisMonth = customers.filter((item) => item.closedAt?.startsWith(currentMonth));
  const importantThisWeek = customers.filter((item) => item.grade === "A" && item.status !== "已成交");
  const stats = [
    { label: "目前客戶", value: customers.length, hint: "全部有效客戶", icon: "🏪", accent: "text-[#1e1e1e]", iconTone: "bg-[#f0faf6] text-[#0f6e56]" },
    { label: "本月新增", value: newThisMonth.length, hint: currentMonth, icon: "＋", accent: "text-[#0f6e56]", iconTone: "bg-[#d4efe5] text-[#083d2a]" },
    { label: "本月成交", value: wonThisMonth.length, hint: currentMonth, icon: "✓", accent: "text-[#0f6e56]", iconTone: "bg-[#d1fae5] text-[#065f46]" },
    { label: "待追蹤", value: followUpCustomers.length, hint: "已有追蹤日期", icon: "⏱", accent: "text-[#8b5e0a]", iconTone: "bg-[#faebd4] text-[#8b5e0a]" },
    { label: "待送樣", value: sampleCustomers.length, hint: "含寄樣試用中", icon: "🍃", accent: "text-[#c07f12]", iconTone: "bg-[#fef8ee] text-[#8b5e0a]" },
    { label: "待報價", value: quoteCustomers.length, hint: "含報價談判中", icon: "🧾", accent: "text-[#7d2850]", iconTone: "bg-[#f5d4e3] text-[#7d2850]" },
    { label: "本週重要客戶", value: importantThisWeek.length, hint: "A 級優先追蹤", icon: "★", accent: "text-[#083d2a]", iconTone: "bg-[#f3f2fe] text-[#3d3698]" },
  ];

  const queues = [
    { label: "待追蹤", customers: followUpCustomers, empty: "目前沒有待追蹤客戶" },
    { label: "待送樣", customers: sampleCustomers, empty: "目前沒有待送樣客戶" },
    { label: "待報價", customers: quoteCustomers, empty: "目前沒有待報價客戶" },
  ];

  const statusCounts = [
    { label: "新名單", color: "#378add" },
    { label: "已建立聯絡", color: "#5e54cc" },
    { label: "寄樣試用中", color: "#1d9e75" },
    { label: "報價談判中", color: "#c07f12" },
    { label: "已成交", color: "#0f6e56" },
  ].map(
    ({ label, color }) => ({ label, color, count: customers.filter((item) => item.status === label).length }),
  );
  const regionCounts = [...new Set(customers.map((item) => item.region))].map((region) => ({ label: region, count: customers.filter((item) => item.region === region).length }));
  const typeCounts = [...new Set(customers.map((item) => item.type))].map((type) => ({ label: type, count: customers.filter((item) => item.type === type).length }));
  const competitorCounts = [...new Set(customers.flatMap((item) => item.competitors))].map((competitor) => ({ label: competitor, count: customers.filter((item) => item.competitors.includes(competitor)).length }));

  return (
    <div className="space-y-5">
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {stats.map((stat) => (
          <article key={stat.label} className="rounded-[10px] border border-[#e0ddd5] bg-white p-5 shadow-[0_1px_3px_rgba(0,0,0,0.08),0_1px_2px_rgba(0,0,0,0.04)]">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#888780]">{stat.label}</p>
                <p className={`mt-2 text-3xl font-bold leading-none tracking-tight ${stat.accent}`}>{stat.value}</p>
                <p className="mt-2 text-xs text-[#888780]">{stat.hint}</p>
              </div>
              <span className={`flex size-10 items-center justify-center rounded-xl text-lg font-black ${stat.iconTone}`}>{stat.icon}</span>
            </div>
          </article>
        ))}
      </section>

      <div className="grid gap-4 xl:grid-cols-2">
        <ChartCard title="開發進度" eyebrow="Status">
          <div className="space-y-3">
            {statusCounts.map(({ label, count, color }) => (
              <BarRow key={label} label={label} count={count} max={Math.max(1, ...statusCounts.map((item) => item.count))} color={color} />
            ))}
          </div>
        </ChartCard>

        <DistributionCard title="各區域客戶數" eyebrow="Region" items={regionCounts} color="#1d9e75" />
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        <DistributionCard title="各茶商競品分布" eyebrow="Competitor" items={competitorCounts} color="#c07f12" />
        <DistributionCard title="各客戶類型占比" eyebrow="Customer Type" items={typeCounts} color="#5e54cc" />
      </div>

      <section className="rounded-[10px] border border-[#e0ddd5] bg-white p-5 shadow-[0_1px_3px_rgba(0,0,0,0.08),0_1px_2px_rgba(0,0,0,0.04)]">
        <div className="mb-5 flex items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#888780]">Action Queue</p>
            <h2 className="mt-1 font-semibold text-[#1e1e1e]">主管行動清單</h2>
            <p className="mt-1 text-sm text-[#888780]">點選客戶即可查看詳情與補資料狀態</p>
          </div>
          <span className="rounded-full bg-[#f0faf6] px-3 py-1.5 text-xs font-semibold text-[#0f6e56]">即時摘要</span>
        </div>
        <div className="grid gap-3 lg:grid-cols-3">
          {queues.map((queue) => <div key={queue.label} className="rounded-[10px] border border-[#eceae3] bg-[#f7f4ef] p-4"><div className="mb-3 flex items-center justify-between"><h3 className="text-sm font-semibold text-[#444441]">{queue.label}</h3><span className="flex size-7 items-center justify-center rounded-full bg-white text-xs font-bold text-[#444441] shadow-sm">{queue.customers.length}</span></div><div className="space-y-2">{queue.customers.length ? queue.customers.map((customer) => <button key={customer.id} type="button" onClick={() => onSelect(customer)} className="flex w-full items-center justify-between rounded-lg bg-white px-3 py-2.5 text-left text-sm shadow-sm transition hover:-translate-y-0.5 hover:text-[#0f6e56]"><span className="font-medium text-[#444441]">{customer.name}</span><span className="text-xs text-[#888780]">{queue.label === "待追蹤" ? customer.nextFollow : customer.region}</span></button>) : <p className="py-3 text-center text-xs text-[#888780]">{queue.empty}</p>}</div></div>)}
        </div>
      </section>
    </div>
  );
}

function ChartCard({ title, eyebrow, children }: { title: string; eyebrow: string; children: ReactNode }) {
  return (
    <section className="rounded-[10px] border border-[#e0ddd5] bg-white p-5 shadow-[0_1px_3px_rgba(0,0,0,0.08),0_1px_2px_rgba(0,0,0,0.04)]">
      <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#888780]">{eyebrow}</p>
      <h2 className="mt-1 font-semibold text-[#444441]">{title}</h2>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function BarRow({ label, count, max, color }: { label: string; count: number; max: number; color: string }) {
  return (
    <div className="grid grid-cols-[88px_1fr_32px] items-center gap-3">
      <span className="truncate text-right text-xs text-[#888780]" title={label}>{label}</span>
      <div className="h-2 overflow-hidden rounded-full bg-[#eceae3]">
        <div className="h-full rounded-full transition-all duration-300" style={{ width: `${count ? Math.max((count / max) * 100, 6) : 0}%`, backgroundColor: color }} />
      </div>
      <span className="text-xs font-semibold text-[#444441]">{count}</span>
    </div>
  );
}

function DistributionCard({ title, eyebrow, items, color }: { title: string; eyebrow: string; items: Array<{ label: string; count: number }>; color: string }) {
  const max = Math.max(1, ...items.map((item) => item.count));
  return (
    <ChartCard title={title} eyebrow={eyebrow}>
      <div className="space-y-3">
        {items.length ? items.map((item) => <BarRow key={item.label} label={item.label} count={item.count} max={max} color={color} />) : <p className="py-4 text-center text-xs text-[#888780]">目前沒有資料</p>}
      </div>
    </ChartCard>
  );
}

function AdminField({ label, required, children }: { label: string; required?: boolean; children: ReactNode }) {
  return <label className="block"><span className="mb-2 block text-sm font-semibold text-[#37362f]">{label}{required && <span className="ml-1 text-rose-700">*</span>}</span>{children}</label>;
}

function AdminMultiChoice({ values, setValues, options, tone = "border-[#d3c29d] bg-white text-[#5c5549]" }: { values: string[]; setValues: (values: string[]) => void; options: readonly string[]; tone?: string }) {
  const [custom, setCustom] = useState("");
  const allOptions = [...new Set([...options, ...values])];
  const toggle = (value: string) => setValues(values.includes(value) ? values.filter((item) => item !== value) : [...values, value]);
  const add = () => {
    const value = custom.trim();
    if (value && !values.includes(value)) setValues([...values, value]);
    setCustom("");
  };

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {allOptions.map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => toggle(option)}
            className={`rounded-lg border px-3 py-2 text-sm font-medium transition ${values.includes(option) ? "border-[#285b39] bg-[#285b39] text-white" : tone}`}
          >
            {option}
          </button>
        ))}
      </div>
      <div className="mt-3 flex gap-2">
        <input
          value={custom}
          onChange={(event) => setCustom(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              add();
            }
          }}
          className={adminInputClass}
          placeholder="自行新增選項"
        />
        <button type="button" onClick={add} className="shrink-0 rounded-xl bg-[#6d5a3b] px-4 text-sm font-bold text-white">新增</button>
      </div>
    </div>
  );
}

function AdminCustomerCreateDialog({ onClose, onCreated }: { onClose: () => void; onCreated: (customer: CustomerRecord) => void }) {
  const [name, setName] = useState("");
  const [region, setRegion] = useState("新北");
  const [contactName, setContactName] = useState("");
  const [phone, setPhone] = useState("");
  const [samples, setSamples] = useState<string[]>([]);
  const [sampleOptions, setSampleOptions] = useState<Record<string, string[]>>(createAdminSampleOptionState);
  const [customSamplesByGroup, setCustomSamplesByGroup] = useState<Record<string, string>>({});
  const [customSample, setCustomSample] = useState("");
  const [notes, setNotes] = useState("");
  const [address, setAddress] = useState("");
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [customerType, setCustomerType] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const complete = Boolean(name.trim() && region && contactName.trim() && phone.trim() && samples.length);

  const toggleSample = (sample: string) => setSamples((current) => current.includes(sample) ? current.filter((item) => item !== sample) : [...current, sample]);

  const addSampleToGroup = (groupLabel: string) => {
    const value = customSamplesByGroup[groupLabel]?.trim();
    if (!value) return;

    setSampleOptions((current) => {
      const currentItems = current[groupLabel] ?? [];
      return currentItems.includes(value) ? current : { ...current, [groupLabel]: [...currentItems, value] };
    });
    setSamples((current) => current.includes(value) ? current : [...current, value]);
    setCustomSamplesByGroup((current) => ({ ...current, [groupLabel]: "" }));
  };

  const addCustomSample = () => {
    const value = customSample.trim();
    if (value && !samples.includes(value)) setSamples((current) => [...current, value]);
    setCustomSample("");
  };

  const submit = async () => {
    if (!complete || saving) return;

    setSaving(true);
    setError("");
    const result = await createQuickCustomerAction({
      name,
      region,
      contactName,
      phone,
      sampleRequests: samples,
      notes,
      address,
      email,
      website,
      customerType,
    });
    setSaving(false);

    if (!result.ok) {
      setError(result.message);
      return;
    }

    onCreated(result.customer);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="admin-create-customer-title" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) onClose(); }}>
      <section className="flex h-[880px] max-h-[calc(100vh-1rem)] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-[#d8c9a9] bg-[#fffdf8] shadow-2xl">
        <header className="shrink-0 flex items-start justify-between gap-4 border-b border-[#e5ddca] bg-[#f6f1e8] px-6 py-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#987541]">Admin Create</p>
            <h2 id="admin-create-customer-title" className="mt-1 text-xl font-black text-[#173f35]">新增廠家</h2>
            <p className="mt-1 text-sm text-[#756d5f]">與快速建檔共用同一套必填規則，補充資料可先略過。</p>
          </div>
          <button type="button" onClick={onClose} disabled={saving} className="rounded-full border border-[#cfbd95] bg-white px-3 py-1.5 text-sm font-bold text-[#6b604f] disabled:opacity-40">關閉</button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
          <div className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
            <section className="space-y-5 rounded-2xl border border-[#cfbd95] bg-[#f6f1e8] p-4">
              <AdminField label="店名／廠商名稱" required>
                <input value={name} onChange={(event) => setName(event.target.value)} className={adminInputClass} autoFocus />
              </AdminField>
              <AdminField label="區域" required>
                <div className="flex flex-wrap gap-2">
                  {adminRegions.map((item) => (
                    <button key={item} type="button" onClick={() => setRegion(item)} className={`rounded-lg border px-3 py-2 text-sm ${region === item ? "border-[#286533] bg-[#286533] text-white" : "border-[#cfbd95] bg-[#fffdf8] text-[#4d4a42]"}`}>{item}</button>
                  ))}
                </div>
              </AdminField>
              <div className="grid gap-4 sm:grid-cols-2">
                <AdminField label="聯絡人" required>
                  <input value={contactName} onChange={(event) => setContactName(event.target.value)} className={adminInputClass} />
                </AdminField>
                <AdminField label="電話" required>
                  <input value={phone} onChange={(event) => setPhone(event.target.value)} className={adminInputClass} inputMode="tel" />
                </AdminField>
              </div>
              <AdminField label="樣品需求" required>
                <div className="space-y-4">
                  {adminSampleGroups.map((group) => (
                    <div key={group.label}>
                      <p className="mb-2 text-xs font-bold text-[#777269]">{group.label}</p>
                      <div className="flex flex-wrap gap-2">
                        {(sampleOptions[group.label] ?? group.items).map((item) => (
                          <button key={item} type="button" onClick={() => toggleSample(item)} className={`rounded-lg border px-3 py-2 text-sm font-medium ${samples.includes(item) ? "border-[#286533] bg-[#286533] text-white" : group.tone}`}>
                            {item}
                          </button>
                        ))}
                      </div>
                      {dynamicAdminSampleGroupLabels.has(group.label) && (
                        <div className="mt-2 flex gap-2">
                          <input
                            value={customSamplesByGroup[group.label] ?? ""}
                            onChange={(event) => setCustomSamplesByGroup((current) => ({ ...current, [group.label]: event.target.value }))}
                            onKeyDown={(event) => {
                              if (event.key === "Enter") {
                                event.preventDefault();
                                addSampleToGroup(group.label);
                              }
                            }}
                            className={adminInputClass}
                            placeholder={`新增${group.label}種類`}
                          />
                          <button type="button" onClick={() => addSampleToGroup(group.label)} className="rounded-xl bg-[#6d5a3b] px-4 text-sm text-white">新增</button>
                        </div>
                      )}
                    </div>
                  ))}
                  <div className="flex gap-2">
                    <input value={customSample} onChange={(event) => setCustomSample(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); addCustomSample(); } }} className={adminInputClass} placeholder="特殊 OEM／其他需求" />
                    <button type="button" onClick={addCustomSample} className="rounded-xl bg-[#765395] px-4 text-sm text-white">新增</button>
                  </div>
                </div>
              </AdminField>
            </section>

            <aside className="space-y-4 rounded-2xl border border-[#cfbd95] bg-white p-4">
              <h3 className="font-bold text-[#173f35]">補充資料</h3>
              <AdminField label="地址"><input value={address} onChange={(event) => setAddress(event.target.value)} className={adminInputClass} /></AdminField>
              <AdminField label="Email"><input value={email} onChange={(event) => setEmail(event.target.value)} type="email" className={adminInputClass} /></AdminField>
              <AdminField label="官網／社群"><input value={website} onChange={(event) => setWebsite(event.target.value)} className={adminInputClass} /></AdminField>
              <AdminField label="客戶類型"><input value={customerType} onChange={(event) => setCustomerType(event.target.value)} className={adminInputClass} /></AdminField>
              <AdminField label="備註"><textarea value={notes} onChange={(event) => setNotes(event.target.value)} className={`${adminInputClass} min-h-28`} /></AdminField>
            </aside>
          </div>

          {error && <p className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
        </div>

        <footer className="shrink-0 grid grid-cols-2 gap-3 border-t border-[#e5ddca] bg-[#fffdf8] px-6 py-4">
          <button type="button" onClick={onClose} disabled={saving} className="rounded-xl border border-[#cfbd95] bg-white py-3 font-bold text-[#6b604f] disabled:opacity-40">取消</button>
          <button type="button" disabled={!complete || saving} onClick={submit} className="rounded-xl bg-[#286533] py-3 font-bold text-white disabled:opacity-40">{saving ? "儲存中..." : "建立單據"}</button>
        </footer>
      </section>
    </div>
  );
}

function CustomersView({ customers, onSelect, canCreate, onCreateClick }: { customers: Customer[]; onSelect: (customer: Customer) => void; canCreate: boolean; onCreateClick: () => void }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [region, setRegion] = useState("");
  const [type, setType] = useState("");
  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return customers.filter((customer) => {
      const matchesQuery = !normalized || [customer.name, customer.contact, customer.phone, customer.region, customer.status, customer.type, ...customer.samples]
        .some((value) => value.toLowerCase().includes(normalized));
      return matchesQuery && (!status || customer.status === status) && (!region || customer.region === region) && (!type || customer.type === type);
    });
  }, [customers, query, region, status, type]);

  return (
    <section className="rounded-2xl border border-[#e0ddd5] bg-[#f7f4ef] p-4 shadow-sm">
      <div className="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-[#1e1e1e]">廠家管理</h2>
          <p className="mt-1 text-sm text-[#888780]">搜尋、查看廠家，或從後台直接建立新的廠家單據。</p>
        </div>
        {canCreate && (
          <button type="button" onClick={onCreateClick} className="rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800">
            ＋ 新增廠家
          </button>
        )}
      </div>
      <div className="grid gap-3 py-4 md:grid-cols-[minmax(220px,1fr)_auto_auto_auto]">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="🔍 搜尋廠家名稱、聯絡人..."
          className="min-w-0 rounded-lg border border-[#e0ddd5] bg-white px-4 py-3 text-sm outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
        />
        <select
          value={region}
          onChange={(event) => setRegion(event.target.value)}
          className="rounded-lg border border-[#e0ddd5] bg-white px-4 py-3 text-sm text-[#444441] outline-none"
        >
          <option value="">全部區域</option>
          {[...new Set(customers.map((item) => item.region))].map((item) => <option key={item}>{item}</option>)}
        </select>
        <select
          value={type}
          onChange={(event) => setType(event.target.value)}
          className="rounded-lg border border-[#e0ddd5] bg-white px-4 py-3 text-sm text-[#444441] outline-none"
        >
          <option value="">全部類型</option>
          {[...new Set(customers.map((item) => item.type))].map((item) => <option key={item}>{item}</option>)}
        </select>
        <select
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          className="rounded-lg border border-[#e0ddd5] bg-white px-4 py-3 text-sm text-[#444441] outline-none"
        >
          <option value="">全部狀態</option>
          {[...new Set(customers.map((item) => item.status))].map((item) => <option key={item}>{item}</option>)}
        </select>
      </div>
      <div className="space-y-3">
        {filtered.map((customer) => (
          <button
            key={customer.id}
            type="button"
            onClick={() => onSelect(customer)}
            className="w-full rounded-xl border border-[#e0ddd5] bg-white p-4 text-left shadow-[0_1px_3px_rgba(0,0,0,0.08),0_1px_2px_rgba(0,0,0,0.04)] transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <h3 className="text-base font-bold text-[#1e1e1e]">{customer.name}</h3>
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#777269]">
                  <span>📍 {customer.region || "—"}</span>
                  <span>👤 {customer.contact || "—"}</span>
                  <span>📞 {customer.phone || "—"}</span>
                  <span>☕ {customer.type || "—"}</span>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {customer.samples.slice(0, 4).map((sample) => <span key={sample} className={`rounded-full px-2.5 py-1 text-xs font-semibold ${sampleBadgeClass(sample)}`}>{sample}</span>)}
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${gradeBadgeClass(customer.grade)}`}>等級 {customer.grade}</span>
                  {customer.nextFollow && <span className="rounded-full bg-blue-100 px-2.5 py-1 text-xs font-semibold text-blue-700">🗓 {customer.nextFollow}</span>}
                </div>
              </div>
              <StatusBadge status={customer.status} />
            </div>
          </button>
        ))}
        {!filtered.length && <p className="rounded-xl border border-[#e0ddd5] bg-white p-8 text-center text-sm text-[#888780]">目前沒有符合條件的廠家。</p>}
      </div>
    </section>
  );
}

function CustomerDetail({
  customer,
  customerRecord,
  onClose,
  onOpenQuotes,
  quotations,
  onQuotationsChange,
  customerTasks,
  taskTypes,
  taskStatuses,
  onTasksChange,
  onUpdated,
  onDeleted,
}: {
  customer: Customer;
  customerRecord?: CustomerRecord;
  onClose: () => void;
  onOpenQuotes: (customer: Customer) => void;
  quotations: Quotation[];
  onQuotationsChange: (quotations: Quotation[]) => void;
  customerTasks: CustomerTask[];
  taskTypes: string[];
  taskStatuses: string[];
  onTasksChange: (tasks: CustomerTask[]) => void;
  onUpdated: (customer: CustomerRecord) => void;
  onDeleted: (customerId: string) => void;
}) {
  const { permissions } = useAccessControl();
  const [isEditing, setIsEditing] = useState(false);
  const [activeTab, setActiveTab] = useState<CustomerDetailTab>("detail");
  const [editModule, setEditModule] = useState<CustomerEditModule>("basic");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [error, setError] = useState("");
  const [name, setName] = useState(customerRecord?.name ?? customer.name);
  const [region, setRegion] = useState(customerRecord?.region ?? customer.region);
  const [contactName, setContactName] = useState(customerRecord?.contactName ?? customer.contact);
  const [phone, setPhone] = useState(customerRecord?.phone ?? customer.phone);
  const [sampleRequests, setSampleRequests] = useState(customerRecord?.sampleRequests ?? customer.samples);
  const [address, setAddress] = useState(customerRecord?.address ?? customer.address);
  const [email, setEmail] = useState(customerRecord?.email ?? customer.email);
  const [website, setWebsite] = useState(customerRecord?.website ?? customer.website);
  const [customerType, setCustomerType] = useState(customerRecord?.customerType ?? customer.type);
  const [customerSource, setCustomerSource] = useState(customerRecord?.customerSource ?? customer.source);
  const [assignedSales, setAssignedSales] = useState(customerRecord?.assignedSales ?? customer.sales);
  const [developmentStatus, setDevelopmentStatus] = useState<DevelopmentStatus>((customerRecord?.developmentStatus ?? customer.status) as DevelopmentStatus);
  const [customerGrade, setCustomerGrade] = useState<CustomerGrade>(customerRecord?.customerGrade ?? customer.grade);
  const [nextFollowUpDate, setNextFollowUpDate] = useState(customerRecord?.nextFollowUpDate ?? customer.nextFollow);
  const [completionStatus, setCompletionStatus] = useState(customerRecord?.completionStatus ?? "待補資料");
  const [teaSuppliers, setTeaSuppliers] = useState(customerRecord?.teaSuppliers ?? customer.competitors);
  const [teaProducts, setTeaProducts] = useState(customerRecord?.teaProducts ?? []);
  const [monthlyUsage, setMonthlyUsage] = useState(customerRecord?.monthlyUsage ?? customer.monthly);
  const [hasOem, setHasOem] = useState(customerRecord?.hasOem ?? false);
  const [oemFactoryName, setOemFactoryName] = useState(customerRecord?.oemFactoryName ?? "");
  const [hasDelivery, setHasDelivery] = useState(customerRecord?.hasDelivery ?? false);
  const [deliveryVehicleCount, setDeliveryVehicleCount] = useState(customerRecord?.deliveryVehicleCount?.toString() ?? "");
  const [isChain, setIsChain] = useState(customerRecord?.isChain ?? false);
  const [branchCount, setBranchCount] = useState(customerRecord?.branchCount?.toString() ?? "");
  const [chainRegions, setChainRegions] = useState(customerRecord?.chainRegions ?? "");
  const [operationMode, setOperationMode] = useState<OperationMode | "">(customerRecord?.operationMode ?? "");
  const [customerPainPoints, setCustomerPainPoints] = useState(customerRecord?.customerPainPoints ?? customer.pain);
  const [longTermStrategy, setLongTermStrategy] = useState(customerRecord?.longTermStrategy ?? customer.strategy);
  const [notes, setNotes] = useState(customerRecord?.notes ?? customer.note);
  const canSave = Boolean(name.trim() && region.trim() && contactName.trim() && phone.trim() && sampleRequests.length);
  const sampleOptions = adminSampleGroups.flatMap((group) => group.items);

  const saveEdit = async () => {
    if (!customerRecord || !canSave || saving) return;

    setSaving(true);
    setError("");
    const result = await createQuickCustomerAction({
      id: customerRecord.id,
      version: customerRecord.version,
      name,
      region,
      contactName,
      phone,
      sampleRequests,
      notes,
      address,
      email,
      website,
      customerType,
      customerSource,
      assignedSales,
      developmentStatus,
      customerGrade,
      nextFollowUpDate,
      completionStatus,
      teaSuppliers,
      teaProducts,
      monthlyUsage,
      hasOem,
      oemFactoryName,
      hasDelivery,
      deliveryVehicleCount,
      isChain,
      branchCount,
      chainRegions,
      operationMode,
      customerPainPoints,
      longTermStrategy,
    });
    setSaving(false);

    if (!result.ok) {
      setError(result.message);
      return;
    }

    onUpdated(result.customer);
    setIsEditing(false);
  };

  const deleteCustomer = async () => {
    if (!customerRecord || deleting) return;

    setDeleting(true);
    setError("");
    const result = await deleteCustomerAction(customerRecord.id);
    setDeleting(false);

    if (!result.ok) {
      setDeleteError(result.message);
      setDeleteDialogOpen(false);
      return;
    }

    setDeleteDialogOpen(false);
    onDeleted(customerRecord.id);
  };

  return (
    <section className="space-y-5">
      <div className="overflow-hidden rounded-2xl border border-[#d8c9a9] bg-slate-50 shadow-sm">
        <header className="flex items-center justify-between gap-3 border-b border-[#e0ddd5] bg-[#f6f1e8] px-6 py-5">
          <button type="button" onClick={onClose} className="text-sm font-medium text-slate-500 hover:text-slate-900">← 返回廠家列表</button>
          <div className="text-center">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#987541]">{isEditing ? "Edit Customer" : "Customer Detail"}</p>
            <h2 id="admin-customer-detail-title" className="mt-1 text-xl font-black text-[#173f35]">{customer.name}</h2>
          </div>
          <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">{isEditing ? "編輯模式" : "查看模式"}</span>
        </header>

        <div className="p-6 sm:p-8">
          {!isEditing && (
            <>
              <section className="rounded-xl border border-[#e0ddd5] bg-white p-5 shadow-[0_1px_3px_rgba(0,0,0,0.08),0_1px_2px_rgba(0,0,0,0.04)]">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h3 className="text-2xl font-black text-[#1e1e1e]">{customer.name}</h3>
                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-[#777269]">
                      <span>📍 {customer.region || "—"}</span>
                      <span>☕ {customer.type || "—"}</span>
                      <span>👤 {customer.contact || "—"}</span>
                      <span>📞 {customer.phone || "—"}</span>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <StatusBadge status={customer.status} />
                    <span className={`rounded-full px-3 py-1.5 text-sm font-bold ring-1 ${gradeBadgeClass(customer.grade)}`}>{customer.grade} · {customer.grade === "A" ? "高潛力" : customer.grade === "B" ? "可培養" : "觀察"}</span>
                  </div>
                </div>
                <div className="mt-5 flex flex-wrap gap-2 [&>button:last-child]:hidden">
                  {customerRecord && permissions.deleteRecords && <button type="button" onClick={() => setDeleteDialogOpen(true)} className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-700">刪除</button>}
                  {customerRecord && permissions.editRecords && <button type="button" onClick={() => setIsEditing(true)} className="rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm">編輯</button>}
                  {permissions.deleteRecords && <button type="button" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-700">刪除</button>}
                </div>
              </section>

              <nav className="mt-5 flex overflow-hidden rounded-t-xl border border-b-0 border-[#e0ddd5] bg-white">
                {customerDetailTabs.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`border-b-2 px-5 py-3 text-sm font-semibold transition ${activeTab === tab.id ? "border-emerald-700 text-emerald-700" : "border-transparent text-[#888780] hover:text-[#1e1e1e]"}`}
                  >
                    {tab.label}
                  </button>
                ))}
              </nav>

              <section className="rounded-b-xl border border-[#e0ddd5] bg-white p-5">
                {activeTab === "detail" && (
                  <div className="space-y-5">
                    <h4 className="text-sm font-bold text-[#777269]">基本資料</h4>
                    <div className="grid gap-3 md:grid-cols-2">
                      <DetailField label="廠商名稱" value={customer.name} />
                      <DetailField label="區域" value={customer.region} />
                      <DetailField label="地址" value={customer.address} />
                      <DetailField label="聯絡人" value={customer.contact} />
                      <DetailField label="電話" value={customer.phone} />
                      <DetailField label="Email" value={customer.email} />
                      <DetailField label="官網／社群" value={customer.website} />
                      <DetailField label="客戶類型" value={customer.type} />
                      <DetailField label="客戶來源" value={customer.source} />
                      <DetailField label="負責業務" value={customer.sales} />
                    </div>
                    <div>
                      <h4 className="border-t border-[#e0ddd5] pt-5 text-sm font-bold text-[#777269]">樣品需求</h4>
                      <div className="mt-3 flex flex-wrap gap-2">{customer.samples.length ? customer.samples.map((sample) => <span key={sample} className={`rounded-full px-2.5 py-1 text-xs font-semibold ${sampleBadgeClass(sample)}`}>{sample}</span>) : <span className="text-sm text-[#888780]">尚未填寫</span>}</div>
                    </div>
                    <div>
                      <h4 className="border-t border-[#e0ddd5] pt-5 text-sm font-bold text-[#777269]">競品茶商</h4>
                      <div className="mt-3 flex flex-wrap gap-2">{customer.competitors.length ? customer.competitors.map((item) => <span key={item} className="rounded-full bg-stone-100 px-2.5 py-1 text-xs font-semibold text-stone-700">{item}</span>) : <span className="text-sm text-[#888780]">尚未填寫</span>}</div>
                    </div>
                  </div>
                )}

                {activeTab === "development" && (
                  <div className="grid gap-3 md:grid-cols-2">
                    <DetailField label="開發狀態" value={<StatusBadge status={customer.status} />} />
                    <DetailField label="客戶等級" value={`等級 ${customer.grade}`} />
                    <DetailField label="下次追蹤日期" value={customer.nextFollow} />
                    <DetailField label="最後更新日期" value={customerRecord?.updatedAt?.slice(0, 10)} />
                    <DetailField label="月用量" value={customer.monthly} />
                    <DetailField label="資料完整度" value={customerRecord?.completionStatus} />
                  </div>
                )}

                {activeTab === "development" && (
                  <div className="mt-6 border-t border-[#e0ddd5] pt-5">
                    <h4 className="mb-3 text-sm font-bold text-[#777269]">商業價值</h4>
                    <div className="grid gap-3 md:grid-cols-2">
                      <DetailField label="目前使用茶商" value={customerRecord?.teaSuppliers?.length ? customerRecord.teaSuppliers.join("、") : customer.competitors.join("、")} />
                      <DetailField label="目前使用茶款" value={customerRecord?.teaProducts?.length ? customerRecord.teaProducts.join("、") : ""} />
                      <DetailField label="月用量" value={customer.monthly} />
                      <DetailField label="是否 OEM" value={customerRecord?.hasOem ? `YES${customerRecord.oemFactoryName ? `｜${customerRecord.oemFactoryName}` : ""}` : "NO"} />
                      <DetailField label="是否配送" value={customerRecord?.hasDelivery ? `YES${customerRecord.deliveryVehicleCount ? `｜${customerRecord.deliveryVehicleCount} 台車` : ""}` : "NO"} />
                      <DetailField label="是否連鎖" value={customerRecord?.isChain ? `YES${customerRecord.branchCount ? `｜${customerRecord.branchCount} 家` : ""}${customerRecord.chainRegions ? `｜${customerRecord.chainRegions}` : ""}${customerRecord.operationMode ? `｜${customerRecord.operationMode}` : ""}` : "NO"} />
                    </div>
                  </div>
                )}

                {activeTab === "quotes" && (
                  permissions.viewQuotes ? (
                    <QuotationManagementView
                      customers={customerRecord ? [customerRecord] : []}
                      initialQuotations={quotations}
                      canManage={permissions.updateQuotes}
                      onQuotationsChange={onQuotationsChange}
                      focusedCustomerId={customerRecord?.id ?? customer.recordId}
                    />
                  ) : (
                    <div className="rounded-xl border border-amber-100 bg-amber-50 p-5 text-sm text-amber-700">
                      目前帳號沒有查看報價單權限。
                    </div>
                  )
                )}

                {false && activeTab === "quotes" && (
                  <div className="rounded-xl border border-emerald-100 bg-emerald-50/60 p-5">
                    <h4 className="font-bold text-[#173f35]">報價單</h4>
                    <p className="mt-2 text-sm text-[#777269]">查看此廠家的報價單，會自動帶入廠家識別。</p>
                    {permissions.viewQuotes && <button type="button" onClick={() => onOpenQuotes(customer)} className="mt-4 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm">查看報價單</button>}
                  </div>
                )}

                {activeTab === "development" && (
                  <div className="mt-6 rounded-xl border border-[#e0ddd5] bg-[#fbfaf7] p-5">
                    <h4 className="mb-3 text-sm font-bold text-[#777269]">商業價值補充</h4>
                    <div className="grid gap-3 md:grid-cols-2">
                      <DetailField label="是否 OEM" value={customerRecord?.hasOem ? "YES" : "NO"} />
                      <DetailField label="代工廠名稱" value={customerRecord?.hasOem ? customerRecord.oemFactoryName : ""} />
                      <DetailField label="是否配送" value={customerRecord?.hasDelivery ? "YES" : "NO"} />
                      <DetailField label="配送車數" value={customerRecord?.hasDelivery && customerRecord.deliveryVehicleCount ? `${customerRecord.deliveryVehicleCount} 台車` : ""} />
                      <DetailField label="是否連鎖" value={customerRecord?.isChain ? "YES" : "NO"} />
                      <DetailField label="連鎖家數" value={customerRecord?.isChain && customerRecord.branchCount ? `${customerRecord.branchCount} 家` : ""} />
                      <DetailField label="連鎖分布區域" value={customerRecord?.isChain ? customerRecord.chainRegions : ""} />
                      <DetailField label="連鎖經營型態" value={customerRecord?.isChain ? customerRecord.operationMode : ""} />
                    </div>
                  </div>
                )}

                {activeTab === "strategy" && (
                  <div className="grid gap-4 md:grid-cols-3">
                    <TextCard title="客戶痛點" text={customer.pain} />
                    <TextCard title="開發策略" text={customer.strategy} />
                    <TextCard title="備註" text={customer.note} />
                  </div>
                )}

                {activeTab === "tasks" && (
                  permissions.viewTasks ? (
                    <TaskManagementView
                      customers={customerRecord ? [customerRecord] : []}
                      initialTasks={customerTasks}
                      taskTypes={taskTypes}
                      taskStatuses={taskStatuses}
                      canManage={permissions.manageTasks}
                      onTasksChange={onTasksChange}
                      focusedCustomerId={customerRecord?.id ?? customer.recordId}
                    />
                  ) : (
                    <div className="rounded-xl border border-amber-100 bg-amber-50 p-5 text-sm text-amber-700">
                      目前帳號沒有查看任務權限。
                    </div>
                  )
                )}

                {false && activeTab === "tasks" && (
                  <div className="rounded-xl border border-[#e0ddd5] bg-[#fbfaf7] p-5 text-sm text-[#777269]">
                    任務資料目前由「任務管理」模組維護。後續可再把此廠家的任務列表嵌入這個分頁。
                  </div>
                )}
              </section>
            </>
          )}
        </div>
      </div>

      {deleteDialogOpen && customerRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" onMouseDown={(event) => { if (event.target === event.currentTarget && !deleting) setDeleteDialogOpen(false); }}>
          <section className="w-full max-w-md rounded-3xl border border-rose-100 bg-white p-6 shadow-2xl" onMouseDown={(event) => event.stopPropagation()}>
            <h3 className="text-lg font-black text-slate-900">確認刪除廠家？</h3>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              這會將「{customerRecord.name}」標記為刪除。若此廠家已有送樣紀錄、報價單或任務，系統會阻擋刪除，避免單據失去對應廠家。
            </p>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <button type="button" onClick={() => setDeleteDialogOpen(false)} disabled={deleting} className="rounded-xl border border-slate-200 bg-white py-3 text-sm font-semibold text-slate-700 disabled:opacity-40">取消</button>
              <button type="button" onClick={deleteCustomer} disabled={deleting} className="rounded-xl bg-rose-600 py-3 text-sm font-semibold text-white disabled:opacity-40">
                {deleting ? "刪除中..." : "確認刪除"}
              </button>
            </div>
          </section>
        </div>
      )}

      {deleteError && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" onMouseDown={(event) => { if (event.target === event.currentTarget) setDeleteError(""); }}>
          <section className="w-full max-w-md rounded-3xl border border-amber-100 bg-white p-6 shadow-2xl" onMouseDown={(event) => event.stopPropagation()}>
            <h3 className="text-lg font-black text-slate-900">無法刪除主檔</h3>
            <p className="mt-3 text-sm leading-6 text-slate-600">{deleteError}</p>
            <button type="button" onClick={() => setDeleteError("")} className="mt-5 w-full rounded-xl bg-emerald-700 py-3 text-sm font-semibold text-white">我知道了</button>
          </section>
        </div>
      )}

      {isEditing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="admin-customer-edit-title" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) setIsEditing(false); }}>
          <section className="flex h-[960px] max-h-[calc(100vh-1rem)] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-[#d8c9a9] bg-[#fffdf8] shadow-2xl" onMouseDown={(event) => event.stopPropagation()}>
            <header className="shrink-0 flex items-center justify-between gap-3 border-b border-[#e0ddd5] bg-[#f6f1e8] px-6 py-5 [&>button:first-child]:invisible">
              <button type="button" onClick={() => setIsEditing(false)} disabled={saving} className="text-sm font-medium text-slate-500 hover:text-slate-900 disabled:opacity-40">取消</button>
              <div className="text-center">
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#987541]">Edit Customer</p>
                <h2 id="admin-customer-edit-title" className="mt-1 text-xl font-black text-[#173f35]">編輯 {customer.name}</h2>
              </div>
              <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">編輯模式</span>
            </header>
            <div className="grid min-h-0 flex-1 overflow-hidden lg:grid-cols-[240px_1fr]">
              <aside className="min-h-0 overflow-y-auto border-b border-[#e0ddd5] bg-[#f6f1e8] p-4 lg:border-b-0 lg:border-r">
                <p className="px-2 text-xs font-bold uppercase tracking-[0.14em] text-[#987541]">Edit Modules</p>
                <div className="mt-3 grid gap-2">
                  {customerEditModules.map((module) => (
                    <button
                      key={module.id}
                      type="button"
                      onClick={() => setEditModule(module.id)}
                      className={`rounded-2xl px-4 py-3 text-left transition ${editModule === module.id ? "bg-[#286533] text-white shadow-sm" : "bg-white text-[#514a3e] hover:bg-[#fffaf0]"}`}
                    >
                      <span className="block text-sm font-black">{module.label}</span>
                      <span className={`mt-1 block text-xs ${editModule === module.id ? "text-white/70" : "text-[#8a806f]"}`}>{module.description}</span>
                    </button>
                  ))}
                </div>
              </aside>

              <div className="flex min-h-0 flex-col p-6 sm:p-8">
                <div className="min-h-0 flex-1 space-y-5 overflow-y-auto pr-1">
              {editModule === "basic" && <section className="rounded-2xl border border-[#cfbd95] bg-[#f6f1e8] p-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <AdminField label="店名／廠商名稱" required><input value={name} onChange={(event) => setName(event.target.value)} className={adminInputClass} /></AdminField>
                  <AdminField label="區域" required>
                    <select value={region} onChange={(event) => setRegion(event.target.value)} className={adminInputClass}>{adminRegions.map((item) => <option key={item}>{item}</option>)}</select>
                  </AdminField>
                  <AdminField label="聯絡人" required><input value={contactName} onChange={(event) => setContactName(event.target.value)} className={adminInputClass} /></AdminField>
                  <AdminField label="電話" required><input value={phone} onChange={(event) => setPhone(event.target.value)} className={adminInputClass} /></AdminField>
                  <AdminField label="地址"><input value={address} onChange={(event) => setAddress(event.target.value)} className={adminInputClass} /></AdminField>
                  <AdminField label="Email"><input value={email} onChange={(event) => setEmail(event.target.value)} className={adminInputClass} /></AdminField>
                  <AdminField label="官網／社群"><input value={website} onChange={(event) => setWebsite(event.target.value)} className={adminInputClass} /></AdminField>
                  <AdminField label="客戶類型"><select value={customerType} onChange={(event) => setCustomerType(event.target.value)} className={adminInputClass}><option value="">未選擇</option>{adminCustomerTypes.map((item) => <option key={item}>{item}</option>)}</select></AdminField>
                  <AdminField label="客戶來源"><select value={customerSource} onChange={(event) => setCustomerSource(event.target.value)} className={adminInputClass}><option value="">未選擇</option>{adminCustomerSources.map((item) => <option key={item}>{item}</option>)}</select></AdminField>
                  <AdminField label="負責業務"><input value={assignedSales} onChange={(event) => setAssignedSales(event.target.value)} className={adminInputClass} /></AdminField>
                </div>
                <div className="mt-4">
                  <AdminField label="樣品需求" required><AdminMultiChoice values={sampleRequests} setValues={setSampleRequests} options={sampleOptions} tone="border-[#d3c29d] bg-white text-[#5c5549]" /></AdminField>
                </div>
              </section>}

              {editModule === "development" && <section className="grid gap-5">
                <div className="space-y-4 rounded-2xl border border-[#cfbd95] bg-white p-4">
                  <h3 className="font-bold text-[#173f35]">開發資訊</h3>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <AdminField label="開發狀態"><select value={developmentStatus} onChange={(event) => setDevelopmentStatus(event.target.value as DevelopmentStatus)} className={adminInputClass}>{developmentStatuses.map((item) => <option key={item}>{item}</option>)}</select></AdminField>
                    <AdminField label="客戶等級"><select value={customerGrade} onChange={(event) => setCustomerGrade(event.target.value as CustomerGrade)} className={adminInputClass}>{adminCustomerGrades.map((item) => <option key={item}>{item}</option>)}</select></AdminField>
                    <AdminField label="下次追蹤日期"><input type="date" value={nextFollowUpDate ?? ""} onChange={(event) => setNextFollowUpDate(event.target.value)} className={adminInputClass} /></AdminField>
                    <AdminField label="資料完整度"><select value={completionStatus} onChange={(event) => setCompletionStatus(event.target.value as "待補資料" | "資料完整")} className={adminInputClass}><option>待補資料</option><option>資料完整</option></select></AdminField>
                  </div>
                </div>
              </section>}

              {editModule === "business" && <section className="grid gap-5 lg:grid-cols-2">
                <div className="space-y-4 rounded-2xl border border-[#cfbd95] bg-white p-4 lg:col-span-2">
                  <h3 className="font-bold text-[#173f35]">商業價值</h3>
                  <div className="grid gap-4 lg:grid-cols-2">
                    <AdminField label="目前使用茶商"><AdminMultiChoice values={teaSuppliers} setValues={setTeaSuppliers} options={adminSupplierOptions} /></AdminField>
                    <AdminField label="目前使用茶款"><AdminMultiChoice values={teaProducts} setValues={setTeaProducts} options={adminTeaOptions} /></AdminField>
                    <AdminField label="月用量"><input value={monthlyUsage} onChange={(event) => setMonthlyUsage(event.target.value)} className={adminInputClass} /></AdminField>
                  </div>
                </div>
                <div className="space-y-3 rounded-2xl border border-[#cfbd95] bg-white p-4">
                  <h3 className="font-bold text-[#173f35]">OEM</h3>
                  <div className="flex gap-2"><button type="button" onClick={() => setHasOem(true)} className={`rounded-lg px-4 py-2 text-sm font-bold ${hasOem ? "bg-[#286533] text-white" : "border border-[#cfbd95] bg-white"}`}>YES</button><button type="button" onClick={() => setHasOem(false)} className={`rounded-lg px-4 py-2 text-sm font-bold ${!hasOem ? "bg-[#286533] text-white" : "border border-[#cfbd95] bg-white"}`}>NO</button></div>
                  {hasOem && <AdminField label="代工廠名稱"><input value={oemFactoryName} onChange={(event) => setOemFactoryName(event.target.value)} className={adminInputClass} /></AdminField>}
                </div>
                <div className="space-y-3 rounded-2xl border border-[#cfbd95] bg-white p-4">
                  <h3 className="font-bold text-[#173f35]">配送</h3>
                  <div className="flex gap-2"><button type="button" onClick={() => setHasDelivery(true)} className={`rounded-lg px-4 py-2 text-sm font-bold ${hasDelivery ? "bg-[#286533] text-white" : "border border-[#cfbd95] bg-white"}`}>YES</button><button type="button" onClick={() => setHasDelivery(false)} className={`rounded-lg px-4 py-2 text-sm font-bold ${!hasDelivery ? "bg-[#286533] text-white" : "border border-[#cfbd95] bg-white"}`}>NO</button></div>
                  {hasDelivery && <AdminField label="約幾台車"><input value={deliveryVehicleCount} onChange={(event) => setDeliveryVehicleCount(event.target.value)} className={adminInputClass} inputMode="numeric" /></AdminField>}
                </div>
                <div className="space-y-3 rounded-2xl border border-[#cfbd95] bg-white p-4">
                  <h3 className="font-bold text-[#173f35]">連鎖</h3>
                  <div className="flex gap-2"><button type="button" onClick={() => setIsChain(true)} className={`rounded-lg px-4 py-2 text-sm font-bold ${isChain ? "bg-[#286533] text-white" : "border border-[#cfbd95] bg-white"}`}>YES</button><button type="button" onClick={() => setIsChain(false)} className={`rounded-lg px-4 py-2 text-sm font-bold ${!isChain ? "bg-[#286533] text-white" : "border border-[#cfbd95] bg-white"}`}>NO</button></div>
                  {isChain && <div className="space-y-3"><AdminField label="家數"><input value={branchCount} onChange={(event) => setBranchCount(event.target.value)} className={adminInputClass} inputMode="numeric" /></AdminField><AdminField label="分布區域"><input value={chainRegions} onChange={(event) => setChainRegions(event.target.value)} className={adminInputClass} /></AdminField><AdminField label="經營型態"><select value={operationMode} onChange={(event) => setOperationMode(event.target.value as OperationMode | "")} className={adminInputClass}><option value="">未選擇</option>{adminOperationModes.map((item) => <option key={item}>{item}</option>)}</select></AdminField></div>}
                </div>
              </section>}

              {editModule === "strategy" && <section className="grid gap-5 lg:grid-cols-3">
                <AdminField label="顧客痛點"><textarea value={customerPainPoints} onChange={(event) => setCustomerPainPoints(event.target.value)} className={`${adminInputClass} min-h-28`} /></AdminField>
                <AdminField label="長期策略"><textarea value={longTermStrategy} onChange={(event) => setLongTermStrategy(event.target.value)} className={`${adminInputClass} min-h-28`} /></AdminField>
                <AdminField label="備註"><textarea value={notes} onChange={(event) => setNotes(event.target.value)} className={`${adminInputClass} min-h-28`} /></AdminField>
              </section>}

              {error && <p className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
              <div className="shrink-0 grid grid-cols-2 gap-3 border-t border-[#e0ddd5] bg-[#fffdf8]/95 pt-4">
                <button type="button" onClick={() => setIsEditing(false)} disabled={saving} className="rounded-xl border border-[#cfbd95] bg-white py-3 font-bold text-[#6b604f] disabled:opacity-40">取消</button>
                <button type="button" onClick={saveEdit} disabled={!canSave || saving} className="rounded-xl bg-[#286533] py-3 font-bold text-white disabled:opacity-40">{saving ? "保存中..." : "保存"}</button>
              </div>
              </div>
            </div>
            </div>
          </section>
        </div>
      )}
    </section>
  );
}

function TextCard({ title, text }: { title: string; text: string }) {
  return <div className="rounded-xl border border-slate-200 bg-white p-5"><h3 className="text-sm font-semibold text-slate-800">{title}</h3><p className="mt-2 text-sm leading-6 text-slate-600">{text || "尚未填寫"}</p></div>;
}

// Legacy mock inventory template kept temporarily while the real inventory module is being connected.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function InventoryView() {
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-100 p-5"><h2 className="font-semibold text-slate-900">樣品庫存盤點</h2><p className="mt-1 text-sm text-slate-500">數量僅供模板確認，不會寫入資料庫</p></div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-3xl text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-400"><tr><th className="px-5 py-3">樣品名稱</th><th className="px-5 py-3">樣品類別</th><th className="px-5 py-3">現有庫存</th><th className="px-5 py-3">單位</th><th className="px-5 py-3">存放位置</th><th className="px-5 py-3">最後更新</th><th className="px-5 py-3">備註</th></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {inventory.map((item) => <tr key={item.name}><td className="px-5 py-4 font-medium text-slate-800">{item.name}</td><td className="px-5 py-4 text-slate-500">{item.category}</td><td className="px-5 py-4"><span className={item.qty <= 5 ? "font-semibold text-rose-600" : "text-slate-700"}>{item.qty}</span></td><td className="px-5 py-4 text-slate-500">{item.unit}</td><td className="px-5 py-4 text-slate-500">{item.location}</td><td className="px-5 py-4 text-slate-500">{item.lastUpdated ?? "2026-06-20"}</td><td className="px-5 py-4 text-slate-500">{item.note || "—"}</td></tr>)}
          </tbody>
        </table>
      </div>
    </section>
  );
}

// Legacy mock task template kept for reference while the real task module is connected.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function TasksView() {
  const [isAdding, setIsAdding] = useState(false);
  const examples = ["寄樣品", "回覆報價", "安排拜訪", "追蹤試喝回饋", "補齊客戶資料"];
  return <section className="rounded-2xl border border-slate-200 bg-white shadow-sm"><div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 p-5"><div><h2 className="font-semibold text-slate-900">任務管理</h2><p className="mt-1 text-sm text-slate-500">每位客戶可建立執行與截止日期明確的任務。</p></div><button type="button" onClick={() => setIsAdding((current) => !current)} className="rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white">＋ 新增任務</button></div>{isAdding && <div className="grid gap-3 border-b border-slate-100 bg-emerald-50/40 p-5 sm:grid-cols-2"><select className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm">{customers.map((customer) => <option key={customer.id}>{customer.name}</option>)}</select><select className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm">{examples.map((example) => <option key={example}>{example}</option>)}</select><label className="text-xs text-slate-500">執行日期<input type="date" className="mt-1 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm" /></label><label className="text-xs text-slate-500">截止日期<input type="date" className="mt-1 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm" /></label><select className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm"><option>待處理</option><option>進行中</option><option>已完成</option><option>延後</option></select><input placeholder="備註" className="rounded-xl border border-slate-200 px-4 py-3 text-sm" /><div className="grid grid-cols-2 gap-2 sm:col-span-2"><button type="button" onClick={() => setIsAdding(false)} className="rounded-xl border border-slate-200 bg-white py-3">取消</button><button type="button" onClick={() => setIsAdding(false)} className="rounded-xl bg-emerald-700 py-3 text-white">儲存畫面</button></div></div>}<div className="divide-y divide-slate-100">{tasks.map((task) => { const customer = customers.find((item) => item.id === task.customerId); const complete = task.status === "已完成"; return <article key={task.id} className="flex gap-4 p-5"><span className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border text-xs ${complete ? "border-emerald-500 bg-emerald-500 text-white" : "border-slate-300 text-transparent"}`}>✓</span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className={`font-medium ${complete ? "text-slate-400 line-through" : "text-slate-900"}`}>{task.title}</h3><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">{task.status}</span></div><p className="mt-1 text-sm text-slate-500">{customer?.name} · 執行 {task.start} · 截止 {task.due}</p>{task.note && <p className="mt-2 text-sm text-slate-400">備註：{task.note}</p>}</div></article>; })}</div></section>;
}

function InventoryManagerView({
  items,
  canManage,
  onItemsChange,
}: {
  items: SampleInventoryItem[];
  canManage: boolean;
  onItemsChange: (items: SampleInventoryItem[]) => void;
}) {
  return <SampleInventoryView initialItems={items} canManage={canManage} onItemsChange={onItemsChange} />;
}

function toCustomerRow(record: CustomerRecord, index: number): Customer {
  return {
    id: index + 1,
    recordId: record.id,
    name: record.name,
    region: record.region,
    address: record.address ?? "",
    contact: record.contactName,
    phone: record.phone,
    email: record.email ?? "",
    website: record.website ?? "",
    type: record.customerType ?? "未分類",
    source: record.customerSource ?? "快速建檔",
    sales: record.assignedSales ?? "未指派",
    status: record.developmentStatus,
    grade: record.customerGrade,
    nextFollow: record.nextFollowUpDate ?? "",
    createdAt: record.createdAt.slice(0, 10),
    closedAt: record.developmentStatus === "已成交" ? record.updatedAt.slice(0, 10) : undefined,
    monthly: record.monthlyUsage ?? "尚未確認",
    samples: record.sampleRequests,
    competitors: record.teaSuppliers,
    pain: record.customerPainPoints ?? "",
    strategy: record.longTermStrategy ?? "",
    note: record.notes ?? "",
  };
}

export function RecordsPrototype({
  customerRecords,
  inventoryItems,
  sampleRecords,
  quotations,
  customerTasks,
  systemOptions,
  onInventoryItemsChange,
  onCustomerRecordsChange,
  onSampleRecordsChange,
  onQuotationsChange,
  onTasksChange,
  rolePreviewOptions = [],
  previewRole,
  showAdminTools = false,
  onPreviewRoleChange,
  displayName,
  email,
}: {
  customerRecords: CustomerRecord[];
  inventoryItems: SampleInventoryItem[];
  sampleRecords: SampleRecord[];
  quotations: Quotation[];
  customerTasks: CustomerTask[];
  systemOptions: SystemOption[];
  onInventoryItemsChange: (items: SampleInventoryItem[]) => void;
  onCustomerRecordsChange: (customers: CustomerRecord[]) => void;
  onSampleRecordsChange: (records: SampleRecord[]) => void;
  onQuotationsChange: (quotations: Quotation[]) => void;
  onTasksChange: (tasks: CustomerTask[]) => void;
  rolePreviewOptions?: RolePreviewOption[];
  previewRole?: RoleCode | "";
  showAdminTools?: boolean;
  onPreviewRoleChange?: (role: RoleCode | "") => void;
  displayName: string;
  email: string;
}) {
  const { role, permissions } = useAccessControl();
  const [view, setView] = useState<View>("dashboard");
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [focusedQuoteCustomerId, setFocusedQuoteCustomerId] = useState<string | null>(null);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [adminMenuOpen, setAdminMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const customerRows = useMemo<Customer[]>(() => customerRecords.map(toCustomerRow), [customerRecords]);
  const allowedNavigation = useMemo(() => navigation.filter((item) => {
    if (item.id === "dashboard") return permissions.viewDashboard;
    if (item.id === "customers") return permissions.viewRecords;
    if (item.id === "samples") return permissions.viewSamples;
    if (item.id === "inventory") return permissions.viewInventory;
    if (item.id === "quotes") return permissions.viewQuotes;
    if (item.id === "tasks") return permissions.viewTasks;
    return false;
  }), [permissions]);
  const activeView = allowedNavigation.some((item) => item.id === view)
    ? view
    : allowedNavigation[0]?.id;
  const currentLabel = navigation.find((item) => item.id === activeView)?.label;
  const taskTypes = optionLabels(systemOptions, "task_type", ["寄樣品", "回覆報價", "安排拜訪", "追蹤試喝回饋", "補齊客戶資料"]);
  const taskStatuses = optionLabels(systemOptions, "task_status", ["待處理", "進行中", "已完成", "延後"]);
  const selectedCustomerRecord = selectedCustomer?.recordId ? customerRecords.find((item) => item.id === selectedCustomer.recordId) : undefined;

  const openCustomer = (customer: Customer) => {
    setSelectedCustomer(customer);
  };

  const openCustomerQuotes = (customer: Customer) => {
    if (!customer.recordId) return;
    setFocusedQuoteCustomerId(customer.recordId);
    setSelectedCustomer(null);
    setView("quotes");
  };

  const switchView = (nextView: View) => {
    setFocusedQuoteCustomerId(null);
    setView(nextView);
  };

  const handleCustomerCreated = (customer: CustomerRecord) => {
    onCustomerRecordsChange([customer, ...customerRecords.filter((item) => item.id !== customer.id)]);
    setIsCreateDialogOpen(false);
    setView("customers");
  };

  const handleCustomerUpdated = (customer: CustomerRecord) => {
    const previousIndex = customerRecords.findIndex((item) => item.id === customer.id);
    onCustomerRecordsChange(customerRecords.map((item) => item.id === customer.id ? customer : item));
    setSelectedCustomer(toCustomerRow(customer, previousIndex >= 0 ? previousIndex : 0));
  };

  const handleCustomerDeleted = (customerId: string) => {
    onCustomerRecordsChange(customerRecords.filter((item) => item.id !== customerId));
    setSelectedCustomer(null);
  };

  return (
    <div className="min-h-screen bg-[#f5f7f4] text-slate-900">
      <aside className={`fixed inset-y-0 left-0 z-30 hidden flex-col overflow-hidden bg-[#173f35] text-white transition-all duration-200 lg:flex ${sidebarCollapsed ? "w-20" : "w-64"}`}>
        <div className="border-b border-white/10 px-3 py-3">
          <button
            type="button"
            onClick={() => setSidebarCollapsed((current) => !current)}
            className="flex w-full items-center justify-center rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-bold text-white/80 transition hover:bg-white/10 hover:text-white"
            title={sidebarCollapsed ? "展開側邊欄" : "收合側邊欄"}
          >
            {sidebarCollapsed ? "☰" : "☰ 收合選單"}
          </button>
        </div>
        <div className={`border-b border-white/10 ${sidebarCollapsed ? "px-3 py-4" : "px-6 py-6"}`}>
          <div className={`flex items-center gap-3 ${sidebarCollapsed ? "justify-center" : ""}`}>
            <span className="flex size-10 items-center justify-center rounded-xl bg-white/10 text-xl">葉</span>
            {!sidebarCollapsed && (
              <div>
                <p className="font-semibold tracking-wide">品超製茶</p>
                <p className="mt-0.5 text-[10px] uppercase tracking-[0.2em] text-white/45">Customer Data System</p>
              </div>
            )}
          </div>
        </div>
        <nav className="flex-1 space-y-1 px-3 py-6">
          {allowedNavigation.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => switchView(item.id)}
              title={sidebarCollapsed ? item.label : undefined}
              className={`flex w-full items-center gap-3 rounded-xl py-3 text-sm transition ${
                sidebarCollapsed ? "justify-center px-0" : "px-4"
              } ${
                activeView === item.id
                  ? "bg-white text-emerald-950 shadow-sm"
                  : "text-white/65 hover:bg-white/8 hover:text-white"
              }`}
            >
              <span className="w-5 text-center text-base">{item.icon}</span>
              {!sidebarCollapsed && <span>{item.label}</span>}
            </button>
          ))}

        </nav>
        <div className={`border-t border-white/10 p-3 ${sidebarCollapsed ? "space-y-2" : "space-y-3"}`}>
          {showAdminTools && (
            <div>
              <button
                type="button"
                onClick={() => {
                  if (sidebarCollapsed) setSidebarCollapsed(false);
                  setAdminMenuOpen((current) => !current);
                  setUserMenuOpen(false);
                }}
                title={sidebarCollapsed ? "系統管理" : undefined}
                className={`flex w-full items-center gap-3 rounded-xl py-3 text-sm font-bold transition ${
                  sidebarCollapsed ? "justify-center px-0" : "px-4"
                } ${
                  adminMenuOpen
                    ? "bg-white text-emerald-950 shadow-sm"
                    : "bg-white/7 text-white/85 hover:bg-white/12 hover:text-white"
                }`}
              >
                <span className="w-5 text-center text-base">⚙</span>
                {!sidebarCollapsed && <span>系統管理</span>}
              </button>

              {adminMenuOpen && !sidebarCollapsed && (
                <div className="mt-2 rounded-2xl border border-white/10 bg-[#224f42] p-3 shadow-2xl">
                  <div className="space-y-1">
                    <Link href="/admin/users" className="block rounded-xl px-3 py-2 text-sm font-semibold text-white/80 transition hover:bg-white/10 hover:text-white">帳號管理</Link>
                    <Link href="/admin/roles" className="block rounded-xl px-3 py-2 text-sm font-semibold text-white/80 transition hover:bg-white/10 hover:text-white">角色權限</Link>
                    <Link href="/admin/settings" className="block rounded-xl px-3 py-2 text-sm font-semibold text-white/80 transition hover:bg-white/10 hover:text-white">系統選項</Link>
                  </div>
                  {rolePreviewOptions.length > 0 && onPreviewRoleChange && (
                    <label className="mt-3 block border-t border-white/10 pt-3 text-[11px] font-black tracking-wide text-emerald-100">
                      角色切換測試
                      <select
                        value={previewRole ?? ""}
                        onChange={(event) => onPreviewRoleChange(event.target.value as RoleCode | "")}
                        className="mt-1 block w-full rounded-xl border border-white/10 bg-white px-3 py-2 text-xs font-bold text-[#285b39] outline-none"
                      >
                        <option value="">使用原帳號角色</option>
                        {rolePreviewOptions.map((previewOption) => <option key={previewOption.code} value={previewOption.code}>{previewOption.name}</option>)}
                      </select>
                    </label>
                  )}
                </div>
              )}
            </div>
          )}

          <div>
            <button
              type="button"
              onClick={() => {
                if (sidebarCollapsed) setSidebarCollapsed(false);
                setUserMenuOpen((current) => !current);
                setAdminMenuOpen(false);
              }}
              title={sidebarCollapsed ? `${displayName} · ${roleLabels[role]}` : undefined}
              className={`flex w-full items-center gap-3 rounded-xl bg-white/7 py-3 text-left text-sm font-bold text-white/85 transition hover:bg-white/12 hover:text-white ${
                sidebarCollapsed ? "justify-center px-0" : "px-4"
              }`}
            >
              <span className="flex size-7 items-center justify-center rounded-full bg-white text-xs font-black text-emerald-950">
                {displayName.slice(0, 1).toUpperCase()}
              </span>
              {!sidebarCollapsed && (
                <span className="min-w-0">
                  <span className="block truncate">{displayName}</span>
                  <span className="block truncate text-[11px] font-medium text-white/50">{roleLabels[role]}</span>
                </span>
              )}
            </button>

            {userMenuOpen && !sidebarCollapsed && (
              <div className="mt-2 rounded-2xl border border-white/10 bg-[#224f42] p-3 shadow-2xl">
                <div className="rounded-xl bg-white/7 px-3 py-2">
                  <p className="truncate text-sm font-bold text-white">{displayName}</p>
                  <p className="mt-0.5 truncate text-xs text-white/55" title={email}>{email}</p>
                  <p className="mt-2 inline-flex rounded-full bg-emerald-100 px-2 py-1 text-[11px] font-bold text-emerald-900">{roleLabels[role]}</p>
                </div>
                <form action={signOutAction} className="mt-2">
                  <button type="submit" className="w-full rounded-xl border border-white/10 px-3 py-2 text-sm font-semibold text-white/80 transition hover:bg-white/10 hover:text-white">登出</button>
                </form>
              </div>
            )}
          </div>
        </div>
      </aside>

      <div className={`transition-all duration-200 ${sidebarCollapsed ? "lg:pl-20" : "lg:pl-64"}`}>
        <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-[#f5f7f4]/90 px-5 py-4 backdrop-blur md:px-8"><div className="mx-auto flex max-w-7xl items-center justify-between"><div><p className="text-xs font-medium text-emerald-700">PIN CHAU CDS · {roleLabels[role]}</p><h1 className="mt-1 text-xl font-semibold">{currentLabel}</h1></div><span className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${permissions.readOnly ? "border-amber-200 bg-amber-50 text-amber-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>{permissions.readOnly ? "唯讀權限" : "可編輯"}</span></div><nav className="mt-4 flex gap-2 overflow-x-auto lg:hidden">{allowedNavigation.map((item) => <button key={item.id} type="button" onClick={() => switchView(item.id)} className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium ${activeView === item.id ? "bg-emerald-800 text-white" : "bg-white text-slate-500"}`}>{item.label}</button>)}</nav></header>
        <main className="p-5 md:p-8">
          {activeView === "dashboard" && <DashboardView customers={customerRows} onSelect={openCustomer} />}
          {activeView === "customers" && (selectedCustomer ? <CustomerDetail customer={selectedCustomer} customerRecord={selectedCustomerRecord} onClose={() => setSelectedCustomer(null)} onOpenQuotes={openCustomerQuotes} quotations={quotations} onQuotationsChange={onQuotationsChange} customerTasks={customerTasks} taskTypes={taskTypes} taskStatuses={taskStatuses} onTasksChange={onTasksChange} onUpdated={handleCustomerUpdated} onDeleted={handleCustomerDeleted} /> : <CustomersView customers={customerRows} onSelect={openCustomer} canCreate={permissions.createRecords} onCreateClick={() => setIsCreateDialogOpen(true)} />)}
          {activeView === "samples" && <SampleManagementView customers={customerRecords} inventoryItems={inventoryItems} initialRecords={sampleRecords} canManage={permissions.updateSamples} onRecordsChange={onSampleRecordsChange} />}
          {activeView === "inventory" && <InventoryManagerView items={inventoryItems} canManage={permissions.manageInventory} onItemsChange={onInventoryItemsChange} />}
          {activeView === "quotes" && <QuotationManagementView customers={customerRecords} initialQuotations={quotations} canManage={permissions.updateQuotes} onQuotationsChange={onQuotationsChange} focusedCustomerId={focusedQuoteCustomerId} />}
          {activeView === "tasks" && <TaskManagementView customers={customerRecords} initialTasks={customerTasks} taskTypes={taskTypes} taskStatuses={taskStatuses} canManage={permissions.manageTasks} onTasksChange={onTasksChange} />}
        </main>
      </div>
      {isCreateDialogOpen && <AdminCustomerCreateDialog onClose={() => setIsCreateDialogOpen(false)} onCreated={handleCustomerCreated} />}
    </div>
  );
}
