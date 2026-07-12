"use client";

import { useState } from "react";
import type { SampleInventoryItem } from "@/features/inventory/types";
import type { Quotation } from "@/features/quotes/types";
import { customers as mockCustomers } from "@/features/records/mock-data";
import type { CustomerRecord } from "@/features/records/types";

export type QuickSection = "home" | "list" | "inventory" | "export" | "dashboard";

const features: Array<{ id: QuickSection; label: string; description: string; icon: string; tone: string }> = [
  { id: "list", label: "廠家", description: "查看已建檔廠家", icon: "店", tone: "bg-emerald-50 text-emerald-700" },
  { id: "inventory", label: "樣品庫存", description: "查看樣品庫存", icon: "樣", tone: "bg-amber-50 text-amber-700" },
  { id: "export", label: "匯出", description: "匯出廠家與報價資料", icon: "出", tone: "bg-slate-100 text-slate-700" },
  { id: "dashboard", label: "儀表板", description: "查看業務進度", icon: "圖", tone: "bg-rose-50 text-rose-700" },
];

function csvCell(value: unknown) {
  const text = value === null || value === undefined ? "" : String(value);
  return `"${text.replaceAll('"', '""')}"`;
}

function toCsv(headers: string[], rows: unknown[][]) {
  return [headers, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n");
}

function downloadCsv(filename: string, csv: string) {
  const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function todayKey() {
  return new Date().toISOString().slice(0, 10).replaceAll("-", "");
}

export function QuickHomeContent({
  onNavigate,
  onCreate,
  canCreate,
}: {
  onNavigate: (section: QuickSection) => void;
  onCreate: () => void;
  canCreate: boolean;
}) {
  return (
    <main className="flex-1 px-5 pb-28 pt-20">
      <p className="text-sm font-medium text-[#286533]">PIN CHAU CDS</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#252521]">茶葉樣品管理</h1>
      <p className="mt-2 text-sm text-[#777269]">快速建立廠家資料，回到後台再補齊樣品、任務與追蹤紀錄。</p>
      <button
        type="button"
        disabled={!canCreate}
        onClick={onCreate}
        className="mt-7 flex w-full items-center gap-4 rounded-2xl bg-[#286533] p-5 text-left text-white shadow-lg shadow-[#286533]/20 transition active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-45"
      >
        <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-white/15 text-4xl font-light">＋</span>
        <span>
          <span className="block text-xl font-bold">{canCreate ? "快速建檔" : "僅可查看"}</span>
          <span className="mt-1 block text-sm text-white/70">{canCreate ? "先記錄關鍵資訊，後續再補完整資料" : "目前角色沒有新增權限"}</span>
        </span>
        <span className="ml-auto text-2xl text-white/60">›</span>
      </button>

      <section className="mt-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-bold text-[#323129]">主功能</h2>
          <span className="text-xs text-[#8b877d]">快速操作</span>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {features.map((feature) => (
            <button
              key={feature.id}
              type="button"
              onClick={() => onNavigate(feature.id)}
              className="rounded-2xl border border-[#ded3bb] bg-[#fffdf8] p-4 text-left shadow-sm transition hover:-translate-y-0.5"
            >
              <span className={`flex size-10 items-center justify-center rounded-xl text-sm font-bold ${feature.tone}`}>{feature.icon}</span>
              <span className="mt-4 block font-bold text-[#333129]">{feature.label}</span>
              <span className="mt-1 block text-xs text-[#8b877d]">{feature.description}</span>
            </button>
          ))}
        </div>
      </section>
    </main>
  );
}

export function QuickInventoryContent({ items }: { items: SampleInventoryItem[] }) {
  const categories = [...new Set(items.map((item) => item.category))];
  const tones: Record<string, string> = {
    茶葉: "bg-emerald-50 text-emerald-700",
    茶包: "bg-amber-50 text-amber-800",
    調味茶: "bg-pink-50 text-pink-700",
    "特殊OEM/其他": "bg-violet-50 text-violet-700",
    其他: "bg-slate-100 text-slate-700",
  };

  return (
    <main className="flex-1 space-y-5 p-4 pb-24">
      {categories.map((category) => {
        const rows = items.filter((item) => item.category === category);
        return (
          <section key={category} className="overflow-hidden rounded-xl border border-[#d8c9a9] bg-[#fffdf8]">
            <div className="flex items-center justify-between bg-[#f6f1e8] px-4 py-3">
              <h2 className="font-bold text-[#37352f]">{category}</h2>
              <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${tones[category] ?? tones.其他}`}>{rows.length} 筆</span>
            </div>
            <div className="divide-y divide-[#eee7d9]">
              {rows.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div>
                    <p className="text-sm font-medium text-[#36342f]">{item.sampleName}</p>
                    <p className="mt-1 text-xs text-[#938e83]">{item.storageLocation || "未填位置"}{item.note ? ` · ${item.note}` : ""}</p>
                  </div>
                  <span className={`text-sm font-bold ${item.quantity <= 5 ? "text-rose-600" : "text-[#286533]"}`}>{item.quantity} {item.unit}</span>
                </div>
              ))}
            </div>
          </section>
        );
      })}
      {!items.length && <p className="rounded-xl border border-[#d8c9a9] bg-[#fffdf8] p-5 text-center text-sm text-[#8b877d]">尚未建立樣品庫存。</p>}
    </main>
  );
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("zh-TW", {
    style: "currency",
    currency: "TWD",
    maximumFractionDigits: 0,
  }).format(value);
}

export function QuickQuotesContent({
  quotations,
  customerRecords,
  focusedCustomerId,
}: {
  quotations: Quotation[];
  customerRecords: CustomerRecord[];
  focusedCustomerId: string;
}) {
  const customerMap = new Map(customerRecords.map((customer) => [customer.id, customer]));
  const focusedCustomer = customerMap.get(focusedCustomerId);
  const visibleQuotations = quotations.filter((quotation) => quotation.customerId === focusedCustomerId);

  return (
    <main className="flex-1 space-y-4 p-4 pb-24">
      {focusedCustomer && (
        <section className="rounded-xl border border-[#d8c9a9] bg-[#f6f1e8] p-4">
          <p className="text-xs font-bold text-[#777269]">目前廠家</p>
          <h2 className="mt-1 text-xl font-bold text-[#252521]">{focusedCustomer.name}</h2>
          <p className="mt-2 text-sm text-[#777269]">以下只顯示此廠家的報價單。</p>
        </section>
      )}

      {visibleQuotations.map((quote) => (
        <article key={quote.id} className="rounded-xl border border-[#d8c9a9] bg-[#fffdf8] p-4 shadow-sm">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-[#286533]">{quote.quotationNo}</p>
              <h2 className="mt-1 font-bold text-[#34322d]">{focusedCustomer?.name ?? "未指定廠家"}</h2>
              <p className="mt-1 text-xs text-[#8b877d]">報價日期：{quote.quoteDate}</p>
            </div>
            <span className="rounded-full bg-[#f0e7d7] px-3 py-1 text-xs text-[#765f39]">{quote.status}</span>
          </div>
          <div className="mt-4 space-y-3">
            {quote.items.map((item) => (
              <div key={item.id} className="grid grid-cols-[44px_1fr_auto] items-center gap-3 rounded-xl bg-[#f6f1e8] p-3">
                <div className="flex size-11 items-center justify-center rounded-lg bg-[#dfeadd] text-xs font-bold text-[#286533]">{item.productImagePath ? "圖" : "品"}</div>
                <div>
                  <p className="text-sm font-semibold text-[#3a3831]">{item.productName}</p>
                  <p className="mt-1 text-xs text-[#8b877d]">{item.specification || "未填規格"} · {item.unit} · 數量 {item.quantity}</p>
                </div>
                <p className="text-sm font-bold text-[#286533]">{formatCurrency(item.subtotal)}</p>
              </div>
            ))}
          </div>
          <div className="mt-4 flex justify-between border-t border-[#eee7d9] pt-3 text-sm">
            <span className="text-[#777269]">報價總額</span>
            <strong className="text-lg text-[#2c2a25]">{formatCurrency(quote.totalAmount)}</strong>
          </div>
          {quote.note && <p className="mt-3 rounded-xl bg-[#f6f1e8] p-3 text-sm text-[#777269]">備註：{quote.note}</p>}
        </article>
      ))}

      {!visibleQuotations.length && (
        <p className="rounded-xl border border-[#d8c9a9] bg-[#fffdf8] p-5 text-center text-sm text-[#8b877d]">
          {focusedCustomer ? `${focusedCustomer.name} 尚未建立報價單。` : "此廠家尚未建立報價單。"}
        </p>
      )}
    </main>
  );
}

export function QuickExportContent({
  customers,
  quotations,
}: {
  customers: CustomerRecord[];
  quotations: Quotation[];
}) {
  const [message, setMessage] = useState("");

  const exportCustomers = (kind: "csv" | "excel") => {
    const csv = toCsv(
      [
        "單據編號",
        "廠商名稱",
        "區域",
        "聯絡人",
        "電話",
        "客戶類型",
        "開發狀態",
        "樣品需求",
        "地址",
        "Email",
        "官網/社群",
        "目前使用茶商",
        "目前使用茶款",
        "月用量",
        "是否OEM",
        "代工廠名稱",
        "是否配送",
        "配送車數",
        "是否連鎖",
        "連鎖家數",
        "連鎖分布",
        "經營型態",
        "備註",
        "最後更新",
      ],
      customers.map((customer) => [
        customer.recordNo,
        customer.name,
        customer.region,
        customer.contactName,
        customer.phone,
        customer.customerType ?? "",
        customer.developmentStatus,
        customer.sampleRequests.join("、"),
        customer.address ?? "",
        customer.email ?? "",
        customer.website ?? "",
        customer.teaSuppliers.join("、"),
        customer.teaProducts.join("、"),
        customer.monthlyUsage ?? "",
        customer.hasOem ? "YES" : "NO",
        customer.oemFactoryName ?? "",
        customer.hasDelivery ? "YES" : "NO",
        customer.deliveryVehicleCount ?? "",
        customer.isChain ? "YES" : "NO",
        customer.branchCount ?? "",
        customer.chainRegions ?? "",
        customer.operationMode ?? "",
        customer.notes ?? "",
        customer.updatedAt,
      ]),
    );

    downloadCsv(`customers_${todayKey()}.csv`, csv);
    setMessage(kind === "excel" ? "已下載 Excel 相容 CSV，可直接用 Excel 開啟。" : "已下載廠家 CSV。");
  };

  const exportQuotations = () => {
    const customerMap = new Map(customers.map((customer) => [customer.id, customer]));
    const rows = quotations.flatMap((quotation) => {
      const customer = customerMap.get(quotation.customerId);
      return quotation.items.map((item) => [
        quotation.quotationNo,
        quotation.quoteDate,
        quotation.status,
        customer?.recordNo ?? "",
        customer?.name ?? "",
        customer?.region ?? "",
        item.productName,
        item.specification ?? "",
        item.unit,
        item.quantity,
        item.unitPrice,
        item.subtotal,
        quotation.totalAmount,
        quotation.quotationAttachmentPath ?? "",
        quotation.note ?? "",
      ]);
    });

    const csv = toCsv(
      [
        "報價單編號",
        "報價日期",
        "報價狀態",
        "廠家單據編號",
        "廠商名稱",
        "區域",
        "商品名稱",
        "規格/包裝量",
        "單位",
        "數量",
        "單價",
        "小計",
        "報價單總額",
        "附件路徑",
        "備註",
      ],
      rows,
    );

    downloadCsv(`quotations_${todayKey()}.csv`, csv);
    setMessage("已下載報價單明細 CSV。");
  };

  return (
    <main className="flex-1 space-y-4 p-4 pb-24">
      {message && <div className="rounded-xl bg-emerald-50 p-3 text-center text-sm text-emerald-700">{message}</div>}
      <div className="rounded-xl border border-[#d8c9a9] bg-[#fffdf8] p-5">
        <span className="flex size-12 items-center justify-center rounded-xl bg-emerald-50 font-bold text-emerald-700">ALL</span>
        <h2 className="mt-4 font-bold text-[#34322d]">廠家總資訊匯出</h2>
        <p className="mt-1 text-sm leading-6 text-[#777269]">匯出目前系統內的廠家資料，包含快速建檔與後台補齊欄位。</p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button type="button" onClick={() => exportCustomers("csv")} className="rounded-xl border border-emerald-200 bg-emerald-50 py-3 text-sm font-semibold text-emerald-700">CSV</button>
          <button type="button" onClick={() => exportCustomers("excel")} className="rounded-xl bg-emerald-700 py-3 text-sm font-semibold text-white">Excel</button>
        </div>
      </div>
      <div className="rounded-xl border border-[#d8c9a9] bg-[#fffdf8] p-5">
        <span className="flex size-12 items-center justify-center rounded-xl bg-sky-50 font-bold text-sky-700">QT</span>
        <h2 className="mt-4 font-bold text-[#34322d]">報價單明細匯出</h2>
        <p className="mt-1 text-sm leading-6 text-[#777269]">匯出所有報價單與品項明細，會帶出對應廠家名稱方便辨識。</p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button type="button" onClick={exportQuotations} className="rounded-xl border border-sky-200 bg-sky-50 py-3 text-sm font-semibold text-sky-700">CSV</button>
          <button type="button" onClick={exportQuotations} className="rounded-xl bg-sky-700 py-3 text-sm font-semibold text-white">Excel</button>
        </div>
      </div>
    </main>
  );
}

export function QuickDashboardContent() {
  const now = new Date();
  const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const stats = [
    ["客戶總數", mockCustomers.length],
    ["本月新增", mockCustomers.filter((item) => item.createdAt.startsWith(month)).length],
    ["本月成交", mockCustomers.filter((item) => item.closedAt?.startsWith(month)).length],
    ["待追蹤", mockCustomers.filter((item) => item.nextFollow && item.status !== "已成交").length],
    ["待送樣", mockCustomers.filter((item) => item.status === "寄樣試用中").length],
    ["待報價", mockCustomers.filter((item) => item.status === "報價談判中").length],
    ["本週重要", mockCustomers.filter((item) => item.grade === "A" && item.status !== "已成交").length],
  ] as const;
  const visualGroups = [
    ["區域", [...new Set(mockCustomers.map((item) => item.region))].map((label) => [label, mockCustomers.filter((item) => item.region === label).length] as const)],
    ["開發狀態", [...new Set(mockCustomers.map((item) => item.status))].map((label) => [label, mockCustomers.filter((item) => item.status === label).length] as const)],
    ["競品茶商", [...new Set(mockCustomers.flatMap((item) => item.competitors))].map((label) => [label, mockCustomers.filter((item) => item.competitors.includes(label)).length] as const)],
    ["客戶類型", [...new Set(mockCustomers.map((item) => item.type))].map((label) => [label, mockCustomers.filter((item) => item.type === label).length] as const)],
  ] as const;

  return (
    <main className="flex-1 p-4 pb-24">
      <div className="grid grid-cols-2 gap-3">
        {stats.map(([label, value]) => (
          <article key={label} className="rounded-xl border border-[#d8c9a9] bg-[#fffdf8] p-4">
            <p className="text-xs text-[#777269]">{label}</p>
            <p className="mt-3 text-3xl font-bold text-[#286533]">{value}</p>
          </article>
        ))}
      </div>
      <div className="mt-5 space-y-4">
        {visualGroups.map(([title, rows]) => (
          <section key={title} className="rounded-xl border border-[#d8c9a9] bg-[#f6f1e8] p-4">
            <h2 className="font-bold text-[#34322d]">{title}分布</h2>
            <div className="mt-3 space-y-2">
              {rows.map(([label, count]) => (
                <div key={label} className="flex items-center gap-3 text-sm">
                  <span className="w-24 truncate text-[#777269]">{label}</span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-white">
                    <div className="h-full rounded-full bg-[#286533]" style={{ width: `${mockCustomers.length ? Math.max((count / mockCustomers.length) * 100, 5) : 0}%` }} />
                  </div>
                  <strong className="w-5 text-right">{count}</strong>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
