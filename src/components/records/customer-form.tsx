"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState, type ReactNode } from "react";
import { saveCustomerAction, type CustomerFormState } from "@/features/records/actions";
import type { PermissionCode } from "@/features/auth/types";
import { canEditAnyRecordGroup, getRecordEditCapabilities } from "@/features/records/permissions";
import { developmentStatuses, type CustomerRecord } from "@/features/records/types";

const initialState: CustomerFormState = { status: "idle", message: "" };
type CustomerFormSection = "detail" | "business" | "strategy";

const regions = [
  "台北", "新北", "桃園", "新竹", "苗栗", "台中", "彰化", "南投", "雲林",
  "嘉義", "台南", "高雄", "屏東", "宜蘭", "花蓮", "台東", "其他",
];

const customerTypes = [
  "早餐店", "飲料店", "咖啡廳", "餐廳", "飯店", "食品工廠", "食品原料商",
  "經銷商", "烘焙原料商", "倉庫", "南北貨", "貿易商", "其他",
];

const customerSources = [
  "陌生開發", "展覽", "介紹", "官網", "社群", "既有客戶轉介", "其他",
];

const sampleGroups = [
  {
    label: "茶葉",
    tone: "border-emerald-200 bg-emerald-50 text-emerald-800",
    items: ["錫蘭300", "阿薩姆180", "阿薩姆200"],
  },
  {
    label: "茶包",
    tone: "border-amber-200 bg-amber-50 text-amber-900",
    items: ["錫蘭", "阿薩姆", "大麥越南", "咖啡紅越南", "大麥印尼", "復刻印尼"],
  },
  {
    label: "調味茶",
    tone: "border-pink-200 bg-pink-50 text-pink-800",
    items: ["P", "L", "E"],
  },
] as const;
const dynamicSampleGroupLabels = new Set(["茶葉", "茶包"]);
const createSampleOptionState = () => Object.fromEntries(sampleGroups.map((group) => [group.label, [...group.items]]));

const supplierOptions = ["裕展", "T世家", "桔揚", "東爵", "大中和", "天仁", "明芳", "立頓"];
const teaOptions = ["阿薩姆", "錫蘭", "伯爵", "麥香", "咖啡"];

const developmentStatusLabels = [
  "新名單",
  "已建立聯絡",
  "寄樣試用中",
  "報價談判中",
  "已成交",
  "結單",
  "停止追蹤",
];

const completionStatusOptions = [
  { value: "待補資料", label: "待補資料" },
  { value: "資料完整", label: "資料完整" },
] as const;

const operationModeOptions = [
  { value: "直營", label: "直營" },
  { value: "加盟", label: "加盟" },
  { value: "合作", label: "合作" },
  { value: "混合", label: "混合" },
] as const;

function Field({
  label,
  required,
  error,
  hint,
  children,
}: {
  label: string;
  required?: boolean;
  error?: string[];
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="text-sm font-bold text-[#514a3e]">
        {label}
        {required && <span className="ml-1 text-rose-700">*</span>}
      </span>
      <span className="mt-2 block">{children}</span>
      {hint && <span className="mt-1 block text-xs text-[#8a806f]">{hint}</span>}
      {error?.[0] && <span className="mt-1 block text-xs text-rose-700">{error[0]}</span>}
    </label>
  );
}

function ReadOnlyInfo({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="rounded-xl border border-[#e0d2b8] bg-[#f8f1e6] px-4 py-3">
      <p className="text-xs font-bold text-[#8a7653]">{label}</p>
      <p className="mt-1 break-words text-sm font-semibold text-[#403a30]">{value || "—"}</p>
    </div>
  );
}

const controlClass = "w-full rounded-xl border border-[#d3c29d] bg-white px-4 py-3 text-sm text-[#37342d] outline-none transition focus:border-[#285b39] focus:ring-4 focus:ring-[#285b39]/10";
const lockedSectionClass = "pointer-events-none opacity-70";

function editStateLabel(canEdit: boolean) {
  return canEdit ? "可編輯" : "僅可查看";
}

function editStateClass(canEdit: boolean) {
  return canEdit
    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
    : "border-[#d7c9a7] bg-[#f4ecd9] text-[#7a633b]";
}

function sectionAccessClass(canEdit: boolean) {
  return canEdit ? "" : lockedSectionClass;
}

function MultiChoice({
  name,
  values,
  setValues,
  options,
  tone = "border-[#d3c29d] bg-white text-[#5c5549]",
}: {
  name: string;
  values: string[];
  setValues: (values: string[]) => void;
  options: readonly string[];
  tone?: string;
}) {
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
      {values.map((value) => <input key={value} type="hidden" name={name} value={value} />)}
      <div className="flex flex-wrap gap-2">
        {allOptions.map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => toggle(option)}
            className={`rounded-lg border px-3 py-2 text-sm font-medium transition ${
              values.includes(option) ? "border-[#285b39] bg-[#285b39] text-white" : tone
            }`}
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
          className={controlClass}
          placeholder="自行新增選項"
        />
        <button type="button" onClick={add} className="shrink-0 rounded-xl bg-[#6d5a3b] px-4 text-sm font-bold text-white">
          新增
        </button>
      </div>
    </div>
  );
}

function formatDateTime(value?: string | null) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("zh-TW", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

export function CustomerForm({
  mode,
  customer,
  permissionCodes = [],
  readOnly = false,
  returnTo,
  initialSection,
}: {
  mode: "quick" | "admin";
  customer?: CustomerRecord;
  permissionCodes?: PermissionCode[];
  readOnly?: boolean;
  returnTo?: string;
  initialSection?: CustomerFormSection;
}) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(saveCustomerAction, initialState);
  const [sampleRequests, setSampleRequests] = useState(customer?.sampleRequests ?? []);
  const [sampleOptions, setSampleOptions] = useState<Record<string, string[]>>(createSampleOptionState);
  const [customSamplesByGroup, setCustomSamplesByGroup] = useState<Record<string, string>>({});
  const [customSample, setCustomSample] = useState("");
  const [teaSuppliers, setTeaSuppliers] = useState(customer?.teaSuppliers ?? []);
  const [teaProducts, setTeaProducts] = useState(customer?.teaProducts ?? []);
  const [hasOem, setHasOem] = useState(customer?.hasOem ?? false);
  const [hasDelivery, setHasDelivery] = useState(customer?.hasDelivery ?? false);
  const [isChain, setIsChain] = useState(customer?.isChain ?? false);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const editCapabilities = getRecordEditCapabilities(permissionCodes, { isCreate: !customer, readOnly });
  const canSubmit = canEditAnyRecordGroup(editCapabilities);
  const groupedSampleOptions = Object.values(sampleOptions).flat();
  const customOnlySamples = sampleRequests.filter((item) => !groupedSampleOptions.some((option) => option === item));
  const cancelTarget = returnTo && returnTo.startsWith("/") && !returnTo.startsWith("//") ? returnTo : "/?mode=admin";
  const cancelLabel = "取消";
  const submitLabel = pending ? "保存中…" : "保存";
  const cancelDialogTitle = customer ? "確定取消編輯？" : "確定取消建立？";
  const cancelDialogDescription = customer ? "尚未儲存的變更將不會保留，系統會回到廠家詳細資訊頁。" : "尚未儲存的資料將不會保留。";
  const toggleSampleRequest = (item: string) => {
    setSampleRequests((current) => current.includes(item) ? current.filter((value) => value !== item) : [...current, item]);
  };
  const addSampleToGroup = (groupLabel: string) => {
    const value = customSamplesByGroup[groupLabel]?.trim();
    if (!value) return;

    setSampleOptions((current) => {
      const currentItems = current[groupLabel] ?? [];
      return currentItems.includes(value) ? current : { ...current, [groupLabel]: [...currentItems, value] };
    });
    setSampleRequests((current) => current.includes(value) ? current : [...current, value]);
    setCustomSamplesByGroup((current) => ({ ...current, [groupLabel]: "" }));
  };

  useEffect(() => {
    if (!initialSection) return;

    let timeoutId: number | undefined;
    const frameId = window.requestAnimationFrame(() => {
      timeoutId = window.setTimeout(() => {
        const target = document.getElementById(initialSection);
        if (!(target instanceof HTMLDetailsElement)) return;

        target.open = true;
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 120);
    });

    return () => {
      window.cancelAnimationFrame(frameId);
      if (timeoutId) window.clearTimeout(timeoutId);
    };
  }, [initialSection]);

  return (
    <form action={formAction} className="space-y-5">
      {customer && (
        <>
          <input type="hidden" name="id" value={customer.id} />
          <input type="hidden" name="version" value={customer.version} />
        </>
      )}
      {returnTo && <input type="hidden" name="returnTo" value={returnTo} />}

      <fieldset disabled={pending} className="space-y-5 disabled:opacity-75">
        {customer && (
          <section className="rounded-3xl border border-[#d3c29d] bg-[#fffdf8] p-5 shadow-sm sm:p-6">
            <div className="mb-5">
              <p className="text-xs font-black tracking-[0.15em] text-[#987541]">RECORD INFO</p>
              <h2 className="mt-1 text-xl font-black text-[#244c32]">建單資訊</h2>
              <p className="mt-1 text-sm text-[#7d7465]">以下為系統紀錄欄位，只顯示不手動修改；其他客戶資料可在下方調整。</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <ReadOnlyInfo label="單據編號" value={customer.recordNo} />
              <ReadOnlyInfo label="建立時間" value={formatDateTime(customer.createdAt)} />
              <ReadOnlyInfo label="最後更新" value={formatDateTime(customer.updatedAt)} />
              <ReadOnlyInfo label="資料版本" value={customer.version} />
              <ReadOnlyInfo label="最後保存者" value={customer.updatedByName ?? customer.updatedBy} />
            </div>
          </section>
        )}

        <section className="rounded-3xl border border-[#d3c29d] bg-[#fffdf8] p-5 shadow-sm sm:p-6">
          <div className="mb-5">
            <p className="text-xs font-black tracking-[0.15em] text-[#987541]">BASIC</p>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-black text-[#244c32]">快速建檔基本資料</h2>
              <span className={`rounded-full border px-2.5 py-1 text-xs font-bold ${editStateClass(editCapabilities.basic)}`}>
                {editStateLabel(editCapabilities.basic)}
              </span>
            </div>
            <p className="mt-1 text-sm text-[#7d7465]">快速建檔建立的資料，在後台也都可以修改。</p>
          </div>

          <div className={`grid gap-5 sm:grid-cols-2 ${sectionAccessClass(editCapabilities.basic)}`} aria-disabled={!editCapabilities.basic}>
            <Field label="店名／廠商名稱" required error={state.fieldErrors?.name}>
              <input name="name" required defaultValue={customer?.name ?? ""} className={controlClass} />
            </Field>
            <Field label="區域" required error={state.fieldErrors?.region}>
              <input name="region" required defaultValue={customer?.region ?? ""} list="region-options" className={controlClass} />
              <datalist id="region-options">{regions.map((region) => <option key={region} value={region} />)}</datalist>
            </Field>
            <Field label="聯絡人" required error={state.fieldErrors?.contactName}>
              <input name="contactName" required defaultValue={customer?.contactName ?? ""} className={controlClass} />
            </Field>
            <Field label="電話" required error={state.fieldErrors?.phone}>
              <input name="phone" required defaultValue={customer?.phone ?? ""} inputMode="tel" className={controlClass} />
            </Field>
          </div>

          <div className={`mt-5 ${sectionAccessClass(editCapabilities.basic)}`} aria-disabled={!editCapabilities.basic}>
            <Field label="樣品需求（可複選）" required error={state.fieldErrors?.sampleRequests}>
              <div className="space-y-3">
                {sampleRequests.map((value) => <input key={value} type="hidden" name="sampleRequests" value={value} />)}
                {sampleGroups.map((group) => (
                  <div key={group.label}>
                    <p className="mb-2 text-xs font-bold text-[#756b5c]">{group.label}</p>
                    <div className="flex flex-wrap gap-2">
                      {(sampleOptions[group.label] ?? group.items).map((item) => (
                        <button
                          key={item}
                          type="button"
                          onClick={() => toggleSampleRequest(item)}
                          className={`rounded-lg border px-3 py-2 text-sm font-medium transition ${
                            sampleRequests.includes(item) ? "border-[#285b39] bg-[#285b39] text-white" : group.tone
                          }`}
                        >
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
                          className={controlClass}
                          placeholder={`新增${group.label}品項`}
                        />
                        <button
                          type="button"
                          onClick={() => addSampleToGroup(group.label)}
                          className="shrink-0 rounded-xl bg-[#6d5a3b] px-4 text-sm font-bold text-white"
                        >
                          新增
                        </button>
                      </div>
                    )}
                  </div>
                ))}
                <div>
                  <p className="mb-2 text-xs font-bold text-violet-700">特殊 OEM／其他</p>
                  <div className="flex gap-2">
                    <input value={customSample} onChange={(event) => setCustomSample(event.target.value)} className={controlClass} placeholder="自行填寫樣品" />
                    <button
                      type="button"
                      onClick={() => {
                        const value = customSample.trim();
                        if (value && !sampleRequests.includes(value)) setSampleRequests([...sampleRequests, value]);
                        setCustomSample("");
                      }}
                      className="shrink-0 rounded-xl bg-violet-700 px-4 text-sm font-bold text-white"
                    >
                      新增
                    </button>
                  </div>
                  {customOnlySamples.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {customOnlySamples.map((item) => (
                        <button
                          key={item}
                          type="button"
                          onClick={() => setSampleRequests(sampleRequests.filter((value) => value !== item))}
                          className="rounded-lg border border-violet-300 bg-violet-50 px-3 py-2 text-sm text-violet-800"
                        >
                          {item} ×
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </Field>
          </div>

          <div className={`mt-5 ${sectionAccessClass(editCapabilities.basic)}`} aria-disabled={!editCapabilities.basic}>
            <Field label="備註">
              <textarea name="notes" defaultValue={customer?.notes ?? ""} className={`${controlClass} min-h-24 resize-y`} />
            </Field>
          </div>
        </section>

        <details id="detail" open={mode === "admin"} className="scroll-mt-6 group rounded-3xl border border-[#d3c29d] bg-[#fffdf8] shadow-sm">
          <summary className="cursor-pointer list-none px-5 py-5 font-black text-[#244c32] sm:px-6">
            後台詳細資料 <span className="ml-2 text-xs font-medium text-[#8a806f]">地址、來源、負責人與客戶類型</span>
            <span className={`ml-2 rounded-full border px-2 py-0.5 text-xs font-bold ${editStateClass(editCapabilities.basic)}`}>
              {editStateLabel(editCapabilities.basic)}
            </span>
            <span className="float-right group-open:rotate-180">⌄</span>
          </summary>
          <div className={`grid gap-5 border-t border-[#e6dcc6] p-5 sm:grid-cols-2 sm:p-6 ${sectionAccessClass(editCapabilities.basic)}`} aria-disabled={!editCapabilities.basic}>
            <Field label="地址">
              <input name="address" defaultValue={customer?.address ?? ""} className={controlClass} />
            </Field>
            <Field label="Email" error={state.fieldErrors?.email}>
              <input name="email" type="email" defaultValue={customer?.email ?? ""} className={controlClass} />
            </Field>
            <Field label="官網／社群媒體">
              <input name="website" defaultValue={customer?.website ?? ""} className={controlClass} />
            </Field>
            <Field label="客戶類型" hint="可從建議選項選擇，也可自行輸入。">
              <input name="customerType" defaultValue={customer?.customerType ?? ""} list="customer-types" className={controlClass} />
              <datalist id="customer-types">{customerTypes.map((item) => <option key={item} value={item} />)}</datalist>
            </Field>
            <Field label="客戶來源">
              <input name="customerSource" defaultValue={customer?.customerSource ?? ""} list="customer-sources" className={controlClass} />
              <datalist id="customer-sources">{customerSources.map((item) => <option key={item} value={item} />)}</datalist>
            </Field>
            <Field label="負責業務">
              <input name="assignedSales" defaultValue={customer?.assignedSales ?? ""} className={controlClass} />
            </Field>
          </div>
        </details>

        <details id="business" open={mode === "admin"} className="scroll-mt-6 group rounded-3xl border border-[#d3c29d] bg-[#fffdf8] shadow-sm">
          <summary className="cursor-pointer list-none px-5 py-5 font-black text-[#244c32] sm:px-6">
            開發與商業價值 <span className="ml-2 text-xs font-medium text-[#8a806f]">狀態、競品、用量、OEM、配送與連鎖資訊</span>
            <span className="float-right group-open:rotate-180">⌄</span>
          </summary>
          <div className="space-y-5 border-t border-[#e6dcc6] p-5 sm:p-6">
            <div className="flex flex-wrap gap-2">
              <span className={`rounded-full border px-2.5 py-1 text-xs font-bold ${editStateClass(editCapabilities.progress)}`}>
                開發進度：{editStateLabel(editCapabilities.progress)}
              </span>
              <span className={`rounded-full border px-2.5 py-1 text-xs font-bold ${editStateClass(editCapabilities.business)}`}>
                商業價值：{editStateLabel(editCapabilities.business)}
              </span>
            </div>

            <div className="grid gap-5 sm:grid-cols-3">
              <div className={sectionAccessClass(editCapabilities.progress)} aria-disabled={!editCapabilities.progress}>
              <Field label="開發狀態">
                <select name="developmentStatus" defaultValue={customer?.developmentStatus ?? developmentStatuses[0]} className={controlClass}>
                  {developmentStatuses.map((status, index) => (
                    <option key={status} value={status}>{developmentStatusLabels[index] ?? status}</option>
                  ))}
                </select>
              </Field>
              </div>
              <div className={sectionAccessClass(editCapabilities.progress)} aria-disabled={!editCapabilities.progress}>
              <Field label="客戶等級">
                <select name="customerGrade" defaultValue={customer?.customerGrade ?? "C"} className={controlClass}>
                  <option value="A">A：高潛力，優先追蹤</option>
                  <option value="B">B：有機會，可持續培養</option>
                  <option value="C">C：低優先，暫時觀察</option>
                </select>
              </Field>
              </div>
              <div className={sectionAccessClass(editCapabilities.basic)} aria-disabled={!editCapabilities.basic}>
              <Field label="資料完整度">
                <select name="completionStatus" defaultValue={customer?.completionStatus ?? completionStatusOptions[0].value} className={controlClass}>
                  {completionStatusOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                </select>
              </Field>
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div className={sectionAccessClass(editCapabilities.progress)} aria-disabled={!editCapabilities.progress}>
              <Field label="下次追蹤日期">
                <input name="nextFollowUpDate" type="date" defaultValue={customer?.nextFollowUpDate ?? ""} className={controlClass} />
              </Field>
              </div>
              <div className={sectionAccessClass(editCapabilities.business)} aria-disabled={!editCapabilities.business}>
              <Field label="月用量">
                <input name="monthlyUsage" defaultValue={customer?.monthlyUsage ?? ""} placeholder="例如：500 kg、50 箱" className={controlClass} />
              </Field>
              </div>
            </div>

            <div className={sectionAccessClass(editCapabilities.business)} aria-disabled={!editCapabilities.business}>
            <Field label="目前使用茶商">
              <MultiChoice name="teaSuppliers" values={teaSuppliers} setValues={setTeaSuppliers} options={supplierOptions} />
            </Field>
            </div>
            <div className={sectionAccessClass(editCapabilities.business)} aria-disabled={!editCapabilities.business}>
            <Field label="目前使用茶款">
              <MultiChoice name="teaProducts" values={teaProducts} setValues={setTeaProducts} options={teaOptions} />
            </Field>
            </div>

            <div className={`grid gap-5 sm:grid-cols-3 ${sectionAccessClass(editCapabilities.business)}`} aria-disabled={!editCapabilities.business}>
              <Field label="是否 OEM" error={state.fieldErrors?.oemFactoryName}>
                <select name="hasOem" value={String(hasOem)} onChange={(event) => setHasOem(event.target.value === "true")} className={controlClass}>
                  <option value="false">NO</option>
                  <option value="true">YES</option>
                </select>
                {hasOem && <input name="oemFactoryName" defaultValue={customer?.oemFactoryName ?? ""} className={`${controlClass} mt-2`} placeholder="代工廠名稱" />}
              </Field>
              <Field label="是否配送" error={state.fieldErrors?.deliveryVehicleCount}>
                <select name="hasDelivery" value={String(hasDelivery)} onChange={(event) => setHasDelivery(event.target.value === "true")} className={controlClass}>
                  <option value="false">NO</option>
                  <option value="true">YES</option>
                </select>
                {hasDelivery && <input name="deliveryVehicleCount" type="number" min="0" defaultValue={customer?.deliveryVehicleCount ?? ""} className={`${controlClass} mt-2`} placeholder="約幾台車" />}
              </Field>
              <Field
                label="是否連鎖"
                error={[
                  ...(state.fieldErrors?.branchCount ?? []),
                  ...(state.fieldErrors?.chainRegions ?? []),
                  ...(state.fieldErrors?.operationMode ?? []),
                ]}
              >
                <select name="isChain" value={String(isChain)} onChange={(event) => setIsChain(event.target.value === "true")} className={controlClass}>
                  <option value="false">NO</option>
                  <option value="true">YES</option>
                </select>
                {isChain && (
                  <div className="mt-2 space-y-2">
                    <input name="branchCount" type="number" min="1" defaultValue={customer?.branchCount ?? ""} className={controlClass} placeholder="家數" />
                    <input name="chainRegions" defaultValue={customer?.chainRegions ?? ""} className={controlClass} placeholder="分布區域" />
                    <select name="operationMode" defaultValue={customer?.operationMode ?? ""} className={controlClass}>
                      <option value="">經營型態</option>
                      {operationModeOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                    </select>
                  </div>
                )}
              </Field>
            </div>
          </div>
        </details>

        <details id="strategy" open={mode === "admin"} className="scroll-mt-6 group rounded-3xl border border-[#d3c29d] bg-[#fffdf8] shadow-sm">
          <summary className="cursor-pointer list-none px-5 py-5 font-black text-[#244c32] sm:px-6">
            策略思考 <span className="ml-2 text-xs font-medium text-[#8a806f]">顧客痛點與長期策略</span>
            <span className={`ml-2 rounded-full border px-2 py-0.5 text-xs font-bold ${editStateClass(editCapabilities.strategy)}`}>
              {editStateLabel(editCapabilities.strategy)}
            </span>
            <span className="float-right group-open:rotate-180">⌄</span>
          </summary>
          <div className={`grid gap-5 border-t border-[#e6dcc6] p-5 sm:grid-cols-2 sm:p-6 ${sectionAccessClass(editCapabilities.strategy)}`} aria-disabled={!editCapabilities.strategy}>
            <Field label="顧客痛點">
              <textarea name="customerPainPoints" defaultValue={customer?.customerPainPoints ?? ""} className={`${controlClass} min-h-28`} />
            </Field>
            <Field label="長期策略">
              <textarea name="longTermStrategy" defaultValue={customer?.longTermStrategy ?? ""} className={`${controlClass} min-h-28`} />
            </Field>
          </div>
        </details>

        {canSubmit && (
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              disabled={pending}
              onClick={() => setCancelDialogOpen(true)}
              className="rounded-2xl border border-[#cbb88b] bg-[#fffdf8] py-4 font-black text-[#6f6047] transition hover:bg-[#f7efdf] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {cancelLabel}
            </button>
            <button
              type="submit"
              disabled={pending || sampleRequests.length === 0}
              className="rounded-2xl bg-[#285b39] py-4 font-black text-white shadow-lg shadow-[#285b39]/20 disabled:cursor-not-allowed disabled:opacity-45"
            >
              {submitLabel}
            </button>
          </div>
        )}
      </fieldset>

      {!canSubmit && <p className="rounded-xl bg-[#f1e8d6] px-4 py-3 text-center text-sm font-bold text-[#765f39]">目前帳號為唯讀權限，不能修改資料。</p>}
      {state.message && <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{state.message}</p>}
      {cancelDialogOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#173f35]/45 px-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="cancel-edit-title">
          <div className="w-full max-w-sm rounded-3xl border border-[#cbb88b] bg-[#fffdf8] p-5 shadow-2xl">
            <div className="flex items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-[#f1e8d6] text-lg">!</span>
              <div>
                <h2 id="cancel-edit-title" className="text-lg font-black text-[#173f35]">{cancelDialogTitle}</h2>
                <p className="mt-2 text-sm leading-6 text-[#756d5f]">{cancelDialogDescription}</p>
              </div>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setCancelDialogOpen(false)}
                className="rounded-2xl border border-[#cbb88b] bg-white py-3 text-sm font-black text-[#6f6047] transition hover:bg-[#f7efdf]"
              >
                繼續編輯
              </button>
              <button
                type="button"
                onClick={() => router.push(cancelTarget)}
                className="rounded-2xl bg-[#285b39] py-3 text-sm font-black text-white shadow-lg shadow-[#285b39]/20 transition hover:bg-[#1f4d2d]"
              >
                確定取消
              </button>
            </div>
          </div>
        </div>
      )}
    </form>
  );
}
