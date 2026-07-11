export const systemOptionGroups = [
  {
    code: "region",
    label: "區域",
    description: "用於快速建檔與廠家資料的區域選項。",
  },
  {
    code: "sample_category",
    label: "樣品分類",
    description: "用於樣品庫存與樣品管理，例如茶葉、茶包、調味茶。",
  },
  {
    code: "sample_item",
    label: "樣品品項",
    description: "用於快速建檔的樣品需求按鈕，例如錫蘭300、阿薩姆茶包。",
  },
  {
    code: "task_type",
    label: "任務類型",
    description: "用於任務管理，例如寄樣品、回覆報價、安排拜訪。",
  },
  {
    code: "task_status",
    label: "任務狀態",
    description: "用於任務管理，例如待處理、進行中、已完成、延後。",
  },
  {
    code: "customer_type",
    label: "客戶類型",
    description: "用於廠家資料，例如早餐店、飲料店、經銷商。",
  },
  {
    code: "customer_source",
    label: "客戶來源",
    description: "用於廠家資料，例如陌生開發、展覽、介紹。",
  },
  {
    code: "development_status",
    label: "開發狀態",
    description: "用於廠家管理與儀表板統計。",
  },
  {
    code: "completion_status",
    label: "資料完整度",
    description: "用於判斷客戶資料是否已補齊。",
  },
  {
    code: "operation_mode",
    label: "連鎖經營型態",
    description: "用於連鎖客戶資料，例如直營、加盟、合作、混合。",
  },
  {
    code: "tea_supplier",
    label: "目前使用茶商",
    description: "用於商業價值資料的競品茶商選項。",
  },
  {
    code: "tea_product",
    label: "目前使用茶款",
    description: "用於商業價值資料的茶款選項。",
  },
  {
    code: "inventory_unit",
    label: "庫存單位",
    description: "用於樣品庫存與送樣數量單位。",
  },
  {
    code: "quotation_status",
    label: "報價狀態",
    description: "用於報價單狀態，例如待回覆、議價中、已成交。",
  },
] as const;

export type SystemOptionGroup = (typeof systemOptionGroups)[number]["code"];

export type SystemOption = {
  id: string;
  optionGroup: SystemOptionGroup;
  code: string;
  label: string;
  color: string | null;
  sortOrder: number;
  isActive: boolean;
  isSystem: boolean;
  createdAt: string;
  createdBy: string | null;
  updatedAt: string;
  updatedBy: string | null;
};
