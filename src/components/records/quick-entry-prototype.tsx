"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import {
  QuickDashboardContent,
  QuickExportContent,
  QuickHomeContent,
  QuickInventoryContent,
  QuickQuotesContent,
  type QuickSection,
} from "@/components/records/quick-home-views";
import { useAccessControl } from "@/features/auth/access-control";
import type { SampleInventoryItem } from "@/features/inventory/types";
import { createQuickCustomerAction } from "@/features/records/actions";
import type { CustomerRecord } from "@/features/records/types";

type Screen = QuickSection | "create" | "detail";

const regions = ["台北", "新北", "桃園", "新竹", "苗栗", "台中", "彰化", "南投", "雲林", "嘉義", "台南", "高雄", "屏東", "宜蘭", "花蓮", "台東", "其他"];

const sampleGroups = [
  { label: "茶葉", tone: "border-emerald-200 bg-emerald-50 text-emerald-800", items: ["錫蘭300", "阿薩姆180", "阿薩姆200"] },
  { label: "茶包", tone: "border-amber-200 bg-amber-50 text-amber-900", items: ["錫蘭", "阿薩姆", "大麥越南", "咖啡紅越南", "大麥印尼", "復刻印尼"] },
  { label: "調味茶", tone: "border-pink-200 bg-pink-50 text-pink-800", items: ["P", "L", "E"] },
] as const;

const dynamicSampleGroupLabels = new Set(["茶葉", "茶包"]);
const createSampleOptionState = () => Object.fromEntries(sampleGroups.map((group) => [group.label, [...group.items]]));
const inputClass = "w-full rounded-xl border border-[#cfbd95] bg-[#fffdf8] px-4 py-3 text-sm text-[#35332e] outline-none focus:border-[#286533] focus:ring-4 focus:ring-[#286533]/10";

function PhoneHeader({ title, back }: { title: string; back?: () => void }) {
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center border-b border-[#e5ddca] bg-[#fffdf8]/95 px-4 backdrop-blur">
      <div className="w-20">
        {back && <button type="button" onClick={back} className="text-sm font-medium text-[#285d34]">← 返回</button>}
      </div>
      <h1 className="flex-1 text-center text-lg font-bold text-[#252521]">{title}</h1>
      <div className="w-20" />
    </header>
  );
}

function BottomNavigation({ onNavigate }: { onNavigate: (screen: QuickSection) => void }) {
  return (
    <nav className="sticky bottom-0 z-20 grid grid-cols-3 border-t border-[#d7c9a7] bg-[#fffdf8]/95 px-6 py-3 backdrop-blur">
      <button type="button" onClick={() => onNavigate("home")} className="flex flex-col items-center gap-1 text-[#286533]"><span className="text-xl">⌂</span><span className="text-xs">店家</span></button>
      <button type="button" onClick={() => onNavigate("list")} className="flex flex-col items-center gap-1 text-[#8a8983]"><span className="text-xl">⌕</span><span className="text-xs">搜尋</span></button>
      <button type="button" onClick={() => onNavigate("export")} className="flex flex-col items-center gap-1 text-[#8a8983]"><span className="text-xl">⇩</span><span className="text-xs">匯出</span></button>
    </nav>
  );
}

function Field({ label, required, children }: { label: string; required?: boolean; children: ReactNode }) {
  return <label className="block"><span className="mb-2 block text-sm font-semibold text-[#37362f]">{label}{required && <span className="ml-1 text-rose-700">*</span>}</span>{children}</label>;
}

function CreateScreen({ onCancel, onCreated }: { onCancel: () => void; onCreated: (customer: CustomerRecord) => void }) {
  const [name, setName] = useState("");
  const [region, setRegion] = useState("新北");
  const [contactName, setContactName] = useState("");
  const [phone, setPhone] = useState("");
  const [samples, setSamples] = useState<string[]>([]);
  const [sampleOptions, setSampleOptions] = useState<Record<string, string[]>>(createSampleOptionState);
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

  const toggle = (sample: string) => setSamples((current) => current.includes(sample) ? current.filter((item) => item !== sample) : [...current, sample]);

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
    <div className="flex min-h-[100dvh] flex-col bg-[#fffdf8]">
      <PhoneHeader title="快速建檔" back={onCancel} />
      <main className="flex-1 space-y-5 p-4 pb-24">
        <section className="space-y-5 rounded-xl border border-[#cfbd95] bg-[#f6f1e8] p-4 shadow-sm">
          <Field label="店名／廠商名稱" required>
            <input value={name} onChange={(event) => setName(event.target.value)} className={inputClass} autoFocus />
          </Field>
          <Field label="區域" required>
            <div className="flex flex-wrap gap-2">
              {regions.map((item) => (
                <button key={item} type="button" onClick={() => setRegion(item)} className={`rounded-lg border px-3 py-2 text-sm ${region === item ? "border-[#286533] bg-[#286533] text-white" : "border-[#cfbd95] bg-[#fffdf8] text-[#4d4a42]"}`}>{item}</button>
              ))}
            </div>
          </Field>
          <Field label="聯絡人" required>
            <input value={contactName} onChange={(event) => setContactName(event.target.value)} className={inputClass} />
          </Field>
          <Field label="電話" required>
            <input value={phone} onChange={(event) => setPhone(event.target.value)} className={inputClass} inputMode="tel" />
          </Field>
          <Field label="樣品需求" required>
            <div className="space-y-4">
              {sampleGroups.map((group) => (
                <div key={group.label}>
                  <p className="mb-2 text-xs font-bold text-[#777269]">{group.label}</p>
                  <div className="flex flex-wrap gap-2">
                    {(sampleOptions[group.label] ?? group.items).map((item) => (
                      <button key={item} type="button" onClick={() => toggle(item)} className={`rounded-lg border px-3 py-2 text-sm font-medium ${samples.includes(item) ? "border-[#286533] bg-[#286533] text-white" : group.tone}`}>
                        {item}
                      </button>
                    ))}
                  </div>
                  {dynamicSampleGroupLabels.has(group.label) && (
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
                        className={inputClass}
                        placeholder={`新增${group.label}種類`}
                      />
                      <button type="button" onClick={() => addSampleToGroup(group.label)} className="rounded-xl bg-[#6d5a3b] px-4 text-sm text-white">新增</button>
                    </div>
                  )}
                </div>
              ))}
              <div className="flex gap-2">
                <input value={customSample} onChange={(event) => setCustomSample(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); addCustomSample(); } }} className={inputClass} placeholder="特殊 OEM／其他需求" />
                <button type="button" onClick={addCustomSample} className="rounded-xl bg-[#765395] px-4 text-sm text-white">新增</button>
              </div>
            </div>
          </Field>
          <Field label="備註">
            <textarea value={notes} onChange={(event) => setNotes(event.target.value)} className={`${inputClass} min-h-24`} />
          </Field>
        </section>

        <details className="rounded-xl border border-[#cfbd95] bg-[#f6f1e8]">
          <summary className="cursor-pointer px-4 py-4 font-bold text-[#285d34]">補充資料，可先略過</summary>
          <div className="space-y-4 border-t border-[#ded2b7] p-4">
            <Field label="地址"><input value={address} onChange={(event) => setAddress(event.target.value)} className={inputClass} /></Field>
            <Field label="Email"><input value={email} onChange={(event) => setEmail(event.target.value)} type="email" className={inputClass} /></Field>
            <Field label="官網／社群"><input value={website} onChange={(event) => setWebsite(event.target.value)} className={inputClass} /></Field>
            <Field label="客戶類型"><input value={customerType} onChange={(event) => setCustomerType(event.target.value)} className={inputClass} /></Field>
          </div>
        </details>

        {error && <p className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
        <div className="grid grid-cols-2 gap-3">
          <button type="button" onClick={onCancel} className="rounded-xl border border-[#cfbd95] bg-white py-3.5 font-medium">取消</button>
          <button type="button" disabled={!complete || saving} onClick={submit} className="rounded-xl bg-[#286533] py-3.5 font-medium text-white disabled:opacity-40">{saving ? "儲存中..." : "建立單據"}</button>
        </div>
      </main>
    </div>
  );
}

function CustomerList({ customers, onBack, onSelect }: { customers: CustomerRecord[]; onBack: () => void; onSelect: (customer: CustomerRecord) => void }) {
  const [query, setQuery] = useState("");
  const normalized = query.trim().toLowerCase();
  const filtered = customers.filter((item) => !normalized || [item.name, item.region, item.contactName, item.phone, item.developmentStatus, ...item.sampleRequests].some((value) => value.toLowerCase().includes(normalized)));

  return (
    <div className="flex min-h-[100dvh] flex-col bg-[#fffdf8]">
      <PhoneHeader title="廠家列表" back={onBack} />
      <main className="flex-1 p-5 pb-24">
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜尋廠商、區域、樣品或狀態" className={inputClass} />
        <div className="mt-5 space-y-3">
          {filtered.map((customer) => (
            <button key={customer.id} type="button" onClick={() => onSelect(customer)} className="w-full rounded-xl border border-[#cfbd95] bg-[#f6f1e8] p-5 text-left shadow-sm">
              <div className="flex justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-[#987541]">{customer.recordNo}</p>
                  <h2 className="mt-1 text-xl font-bold">{customer.name}</h2>
                  <p className="mt-2 text-sm text-[#68645b]">{customer.contactName} · {customer.phone}</p>
                </div>
                <span className="h-fit rounded-full bg-[#286533] px-3 py-1 text-sm text-white">{customer.region}</span>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">{customer.sampleRequests.map((sample) => <span key={sample} className="rounded-full border border-[#d8c9a9] bg-white px-2.5 py-1 text-xs">{sample}</span>)}</div>
              <p className="mt-3 text-xs font-bold text-[#8a6518]">{customer.developmentStatus}</p>
            </button>
          ))}
        </div>
      </main>
    </div>
  );
}

function CustomerDetail({ customer, onBack, canEdit, previewRole }: { customer: CustomerRecord; onBack: () => void; canEdit: boolean; previewRole?: string }) {
  const detailHref = `/customers/${customer.id}${previewRole ? `?previewRole=${previewRole}` : ""}`;

  return (
    <div className="flex min-h-[100dvh] flex-col bg-[#fffdf8]">
      <PhoneHeader title="店家詳細資訊" back={onBack} />
      <main className="flex-1 p-4 pb-10">
        <section className="rounded-xl border border-[#cfbd95] bg-[#f6f1e8] p-4">
          <p className="text-xs text-[#777269]">廠家名稱</p>
          <h2 className="mt-1 text-2xl font-bold">{customer.name}</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            <span className="rounded-full bg-[#286533] px-3 py-1 text-xs text-white">{customer.region}</span>
            <span className="rounded-full bg-[#fff4cf] px-3 py-1 text-xs text-[#8a6518]">{customer.developmentStatus}</span>
            {!canEdit && <span className="rounded-full bg-[#f1e8d6] px-3 py-1 text-xs font-bold text-[#765f39]">僅可查看</span>}
          </div>
          <p className="mt-3 text-sm">{customer.contactName} · {customer.phone}</p>
          <div className="mt-4 flex flex-wrap gap-2">{customer.sampleRequests.map((sample) => <span key={sample} className="rounded-full border border-[#d8c9a9] bg-white px-2.5 py-1 text-xs">{sample}</span>)}</div>
        </section>

        <section className="mt-5 rounded-xl border border-[#cfbd95] bg-[#f6f1e8] p-4">
          <h3 className="font-bold">詳細資料</h3>
          <dl className="mt-4 grid gap-4 sm:grid-cols-2">
            {[
              ["地址", customer.address],
              ["Email", customer.email],
              ["官網／社群", customer.website],
              ["客戶類型", customer.customerType],
              ["負責業務", customer.assignedSales],
              ["下次追蹤", customer.nextFollowUpDate],
            ].map(([label, value]) => <div key={label}><dt className="text-xs text-[#777269]">{label}</dt><dd className="mt-1 text-sm font-medium">{value || "未填寫"}</dd></div>)}
          </dl>
        </section>

        <Link href={detailHref} className="mt-5 block w-full rounded-xl bg-[#286533] py-3.5 text-center font-bold text-white">
          {canEdit ? "編輯廠家資料" : "查看廠家資料"}
        </Link>
      </main>
    </div>
  );
}

export function QuickEntryPrototype({ initialCustomers, inventoryItems, onCustomerCreated, previewRole }: { initialCustomers: CustomerRecord[]; inventoryItems: SampleInventoryItem[]; onCustomerCreated: (customer: CustomerRecord) => void; previewRole?: string }) {
  const { permissions } = useAccessControl();
  const [screen, setScreen] = useState<Screen>("home");
  const [, setScreenHistory] = useState<Screen[]>([]);
  const [customers, setCustomers] = useState(initialCustomers);
  const [selected, setSelected] = useState<CustomerRecord | null>(null);

  const goTo = (target: Screen) => {
    setScreenHistory((current) => [...current, screen]);
    setScreen(target);
  };

  const goBack = (fallback: Screen = "home") => {
    setScreenHistory((current) => {
      const previous = current.at(-1);
      setScreen(previous ?? fallback);
      return previous ? current.slice(0, -1) : current;
    });
  };

  const navigate = (target: QuickSection) => goTo(target);

  if (screen === "create" && permissions.createRecords) {
    return <CreateScreen onCancel={() => goBack("home")} onCreated={(customer) => { setCustomers((current) => [customer, ...current]); onCustomerCreated(customer); setSelected(customer); setScreen("detail"); }} />;
  }
  if (screen === "detail" && selected) return <CustomerDetail customer={selected} onBack={() => goBack("list")} canEdit={permissions.editRecords} previewRole={previewRole} />;
  if (screen === "list" || screen === "search") return <CustomerList customers={customers} onBack={() => goBack("home")} onSelect={(customer) => { setSelected(customer); goTo("detail"); }} />;
  if (screen === "inventory") return <div className="flex min-h-[100dvh] flex-col bg-[#fffdf8]"><PhoneHeader title="樣品庫存" back={() => goBack("home")} /><QuickInventoryContent items={inventoryItems} /><BottomNavigation onNavigate={navigate} /></div>;
  if (screen === "quotes") return <div className="flex min-h-[100dvh] flex-col bg-[#fffdf8]"><PhoneHeader title="報價單" back={() => goBack("home")} /><QuickQuotesContent /><BottomNavigation onNavigate={navigate} /></div>;
  if (screen === "export") return <div className="flex min-h-[100dvh] flex-col bg-[#fffdf8]"><PhoneHeader title="匯出" back={() => goBack("home")} /><QuickExportContent /><BottomNavigation onNavigate={navigate} /></div>;
  if (screen === "dashboard") return <div className="flex min-h-[100dvh] flex-col bg-[#fffdf8]"><PhoneHeader title="儀表板" back={() => goBack("home")} /><QuickDashboardContent /><BottomNavigation onNavigate={navigate} /></div>;

  return (
    <div className="flex min-h-[100dvh] flex-col bg-[#fffdf8]">
      <QuickHomeContent onNavigate={navigate} onCreate={() => goTo("create")} canCreate={permissions.createRecords} />
      <section className="px-5 pb-5">
        <h2 className="mb-3 font-bold">最近建檔</h2>
        <div className="space-y-3">
          {customers.slice(0, 3).map((customer) => (
            <button key={customer.id} type="button" onClick={() => { setSelected(customer); goTo("detail"); }} className="w-full rounded-xl border border-[#ded3bb] bg-[#fffdf8] p-4 text-left">
              <div className="flex justify-between">
                <strong>{customer.name}</strong>
                <span className="rounded-full bg-[#286533] px-3 py-1 text-xs text-white">{customer.region}</span>
              </div>
              <p className="mt-2 text-sm text-[#777269]">{customer.contactName} · {customer.developmentStatus}</p>
            </button>
          ))}
        </div>
      </section>
      <BottomNavigation onNavigate={navigate} />
    </div>
  );
}
