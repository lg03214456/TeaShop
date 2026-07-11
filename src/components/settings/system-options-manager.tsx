"use client";

import { useMemo, useState, useTransition } from "react";
import { saveSystemOptionAction, toggleSystemOptionAction } from "@/features/settings/actions";
import { systemOptionGroups, type SystemOption, type SystemOptionGroup } from "@/features/settings/types";

type Draft = {
  id?: string;
  optionGroup: SystemOptionGroup;
  code: string;
  label: string;
  color: string;
  sortOrder: number;
  isActive: boolean;
};

const emptyDraft: Draft = {
  optionGroup: "sample_category",
  code: "",
  label: "",
  color: "",
  sortOrder: 0,
  isActive: true,
};

const colorOptions = [
  { value: "", label: "無顏色" },
  { value: "green", label: "綠色" },
  { value: "brown", label: "咖啡色" },
  { value: "pink", label: "粉紅色" },
  { value: "purple", label: "紫色" },
  { value: "amber", label: "茶金色" },
  { value: "slate", label: "灰色" },
];

const colorClassNames: Record<string, string> = {
  green: "bg-[#e3efe2] text-[#285b39] border-[#a9c8a7]",
  brown: "bg-[#efe4d5] text-[#76542e] border-[#cbb08c]",
  pink: "bg-[#f7e4e9] text-[#8b4960] border-[#e1b2c0]",
  purple: "bg-[#eee6f6] text-[#65448e] border-[#cab7df]",
  amber: "bg-[#f7ecd0] text-[#8a6420] border-[#d9bd75]",
  slate: "bg-[#eceff1] text-[#59636b] border-[#cfd6dc]",
};

function toDraft(option: SystemOption): Draft {
  return {
    id: option.id,
    optionGroup: option.optionGroup,
    code: option.code,
    label: option.label,
    color: option.color ?? "",
    sortOrder: option.sortOrder,
    isActive: option.isActive,
  };
}

function normalizeOptionCode(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, "_")
    .replace(/^_+/, "")
    .replace(/_+$/, "");
}

export function SystemOptionsManager({ initialOptions, canManage }: { initialOptions: SystemOption[]; canManage: boolean }) {
  const [options, setOptions] = useState(initialOptions);
  const [activeGroup, setActiveGroup] = useState<SystemOptionGroup>("sample_category");
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [message, setMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]> | undefined>();
  const [isPending, startTransition] = useTransition();

  const groupedOptions = useMemo(() => {
    const initialGroups = systemOptionGroups.reduce((mapping, group) => {
      mapping[group.code] = [];
      return mapping;
    }, {} as Record<SystemOptionGroup, SystemOption[]>);
    return systemOptionGroups.reduce<Record<SystemOptionGroup, SystemOption[]>>(
      (mapping, group) => {
        mapping[group.code] = options.filter((option) => option.optionGroup === group.code);
        return mapping;
      },
      initialGroups,
    );
  }, [options]);

  const currentGroup = systemOptionGroups.find((group) => group.code === activeGroup) ?? systemOptionGroups[0];

  const updateDraft = <Key extends keyof Draft>(key: Key, value: Draft[Key]) => {
    setDraft((current) => ({ ...current, [key]: value }));
  };

  const startCreate = (optionGroup: SystemOptionGroup = activeGroup) => {
    setDraft({ ...emptyDraft, optionGroup, sortOrder: groupedOptions[optionGroup].length * 10 + 10 });
    setFieldErrors(undefined);
    setMessage(null);
  };

  const saveDraft = () => {
    if (!canManage) return;
    setMessage(null);
    setFieldErrors(undefined);

    startTransition(async () => {
      const result = await saveSystemOptionAction({
        ...draft,
        code: normalizeOptionCode(draft.code),
        color: draft.color || undefined,
      });

      if (!result.ok) {
        setMessage(result.message);
        setFieldErrors(result.fieldErrors);
        return;
      }

      setOptions((current) => {
        const exists = current.some((option) => option.id === result.option.id);
        const next = exists ? current.map((option) => (option.id === result.option.id ? result.option : option)) : [...current, result.option];
        return next.sort((a, b) => a.optionGroup.localeCompare(b.optionGroup) || a.sortOrder - b.sortOrder || a.label.localeCompare(b.label));
      });
      setActiveGroup(result.option.optionGroup);
      setDraft(toDraft(result.option));
      setMessage(result.message);
    });
  };

  const toggleActiveState = (option: SystemOption) => {
    if (!canManage) return;
    setMessage(null);

    startTransition(async () => {
      const result = await toggleSystemOptionAction(option.id, !option.isActive);
      if (!result.ok) {
        setMessage(result.message);
        return;
      }

      setOptions((current) => current.map((item) => (item.id === option.id ? { ...item, isActive: !item.isActive } : item)));
      setMessage(result.message);
    });
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_24rem]">
      <section className="rounded-3xl border border-[#d2c29e] bg-[#fffdf8] shadow-xl shadow-[#705729]/5">
        <div className="border-b border-[#e3d8bf] px-5 py-4">
          <h2 className="text-lg font-black text-[#173f35]">系統選項</h2>
          <p className="mt-1 text-sm leading-6 text-[#756d5f]">集中維護常用下拉選項與按鈕分類，避免建單畫面到處新增零散選項。</p>
        </div>

        <div className="flex gap-2 overflow-x-auto border-b border-[#e9dec8] px-5 py-3">
          {systemOptionGroups.map((group) => (
            <button
              key={group.code}
              type="button"
              onClick={() => {
                setActiveGroup(group.code);
                startCreate(group.code);
              }}
              className={`shrink-0 rounded-full px-4 py-2 text-sm font-bold transition ${activeGroup === group.code ? "bg-[#285b39] text-white" : "border border-[#d8c9a6] bg-white text-[#5d6549] hover:bg-[#f5efdf]"}`}
            >
              {group.label}
            </button>
          ))}
        </div>

        <div className="p-5">
          <div className="mb-4 rounded-2xl border border-[#e5d7b8] bg-[#fbf7ee] px-4 py-3">
            <p className="font-bold text-[#2b5036]">{currentGroup.label}</p>
            <p className="mt-1 text-sm text-[#7b715f]">{currentGroup.description}</p>
          </div>

          <div className="grid gap-3">
            {groupedOptions[activeGroup].map((option) => (
              <article key={option.id} className={`rounded-2xl border px-4 py-3 ${option.isActive ? "border-[#d7c69d] bg-white" : "border-[#ded8ca] bg-[#f6f1e8] opacity-70"}`}>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`rounded-full border px-3 py-1 text-xs font-black ${option.color ? colorClassNames[option.color] ?? colorClassNames.slate : "border-[#d8c9a6] bg-[#fffdf8] text-[#6b604e]"}`}>
                        {option.label}
                      </span>
                      {option.isSystem && <span className="rounded-full bg-[#e8efe2] px-2 py-0.5 text-[10px] font-bold text-[#285b39]">系統預設</span>}
                      {!option.isActive && <span className="rounded-full bg-[#eee6dc] px-2 py-0.5 text-[10px] font-bold text-[#8a6240]">已停用</span>}
                    </div>
                    <p className="mt-2 text-xs text-[#827767]">代碼：{option.code}｜排序：{option.sortOrder}</p>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={!canManage}
                      onClick={() => {
                        setDraft(toDraft(option));
                        setActiveGroup(option.optionGroup);
                        setFieldErrors(undefined);
                        setMessage(null);
                      }}
                      className="rounded-xl border border-[#bca779] px-3 py-2 text-xs font-bold text-[#285b39] transition hover:bg-[#f7f0df] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      編輯
                    </button>
                    <button
                      type="button"
                      disabled={!canManage}
                      onClick={() => toggleActiveState(option)}
                      className="rounded-xl border border-[#d8c9a6] px-3 py-2 text-xs font-bold text-[#6c604c] transition hover:bg-[#f7f0df] disabled:cursor-not-allowed disabled:opacity-50"
                      title={option.isSystem ? "系統預設選項可停用；停用後不會出現在操作畫面的選項中" : undefined}
                    >
                      {option.isActive ? "停用" : "啟用"}
                    </button>
                  </div>
                </div>
              </article>
            ))}

            {groupedOptions[activeGroup].length === 0 && (
              <div className="rounded-2xl border border-dashed border-[#d2c29e] bg-[#fffdf8] px-5 py-10 text-center text-sm text-[#827767]">
                目前沒有選項。請先新增第一筆。
              </div>
            )}
          </div>
        </div>
      </section>

      <aside className="rounded-3xl border border-[#d2c29e] bg-[#fffdf8] p-5 shadow-xl shadow-[#705729]/5 lg:sticky lg:top-5 lg:self-start">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-black text-[#173f35]">{draft.id ? "編輯選項" : "新增選項"}</h2>
            <p className="mt-1 text-sm text-[#756d5f]">代碼建議使用英文，日後資料串接比較穩。</p>
          </div>
          <button type="button" onClick={() => startCreate(activeGroup)} className="rounded-full border border-[#d8c9a6] px-3 py-1.5 text-xs font-bold text-[#285b39]">
            清空
          </button>
        </div>

        {!canManage && (
          <div className="mt-4 rounded-2xl border border-[#e0c8a0] bg-[#fff8e8] px-4 py-3 text-sm text-[#7c5d31]">
            目前角色只有查看權限，不能新增或編輯系統選項。
          </div>
        )}

        {message && <div className="mt-4 rounded-2xl border border-[#d8c9a6] bg-[#fbf7ee] px-4 py-3 text-sm font-semibold text-[#285b39]">{message}</div>}

        <div className="mt-5 grid gap-4">
          <label className="grid gap-1.5 text-sm font-bold text-[#4e4639]">
            選項群組
            <select
              value={draft.optionGroup}
              disabled={!canManage}
              onChange={(event) => updateDraft("optionGroup", event.target.value as SystemOptionGroup)}
              className="rounded-xl border border-[#d8c9a6] bg-white px-3 py-2.5 font-medium outline-none focus:border-[#285b39] disabled:bg-[#f4efe5]"
            >
              {systemOptionGroups.map((group) => <option key={group.code} value={group.code}>{group.label}</option>)}
            </select>
          </label>

          <label className="grid gap-1.5 text-sm font-bold text-[#4e4639]">
            顯示名稱 *
            <input
              value={draft.label}
              disabled={!canManage}
              onChange={(event) => updateDraft("label", event.target.value)}
              className="rounded-xl border border-[#d8c9a6] bg-white px-3 py-2.5 font-medium outline-none focus:border-[#285b39] disabled:bg-[#f4efe5]"
              placeholder="例如：早餐店、寄樣品、茶葉"
            />
            {fieldErrors?.label?.[0] && <span className="text-xs text-rose-700">{fieldErrors.label[0]}</span>}
          </label>

          <label className="grid gap-1.5 text-sm font-bold text-[#4e4639]">
            選項代碼 *
            <input
              value={draft.code}
              disabled={!canManage || Boolean(draft.id)}
              onChange={(event) => updateDraft("code", normalizeOptionCode(event.target.value))}
              className="rounded-xl border border-[#d8c9a6] bg-white px-3 py-2.5 font-medium outline-none focus:border-[#285b39] disabled:bg-[#f4efe5]"
              placeholder="例如：breakfast"
            />
            {draft.id && <span className="text-xs text-[#8a806f]">已建立的代碼先鎖定，避免影響既有資料。</span>}
            {fieldErrors?.code?.[0] && <span className="text-xs text-rose-700">{fieldErrors.code[0]}</span>}
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="grid gap-1.5 text-sm font-bold text-[#4e4639]">
              顏色
              <select
                value={draft.color}
                disabled={!canManage}
                onChange={(event) => updateDraft("color", event.target.value)}
                className="rounded-xl border border-[#d8c9a6] bg-white px-3 py-2.5 font-medium outline-none focus:border-[#285b39] disabled:bg-[#f4efe5]"
              >
                {colorOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            </label>

            <label className="grid gap-1.5 text-sm font-bold text-[#4e4639]">
              排序
              <input
                type="number"
                min={0}
                value={draft.sortOrder}
                disabled={!canManage}
                onChange={(event) => updateDraft("sortOrder", Number(event.target.value))}
                className="rounded-xl border border-[#d8c9a6] bg-white px-3 py-2.5 font-medium outline-none focus:border-[#285b39] disabled:bg-[#f4efe5]"
              />
            </label>
          </div>

          <label className="flex items-center gap-2 rounded-2xl border border-[#e3d8bf] bg-[#fbf7ee] px-4 py-3 text-sm font-bold text-[#4e4639]">
            <input
              type="checkbox"
              checked={draft.isActive}
              disabled={!canManage}
              onChange={(event) => updateDraft("isActive", event.target.checked)}
              className="size-4 accent-[#285b39]"
            />
            啟用此選項
          </label>

          <button
            type="button"
            disabled={!canManage || isPending}
            onClick={saveDraft}
            className="rounded-2xl bg-[#285b39] px-5 py-3 text-sm font-black text-white shadow-lg shadow-[#285b39]/15 transition hover:bg-[#1f4b2d] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isPending ? "儲存中..." : "儲存系統選項"}
          </button>
        </div>
      </aside>
    </div>
  );
}
