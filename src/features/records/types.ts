export const developmentStatuses = [
  "新名單",
  "已建立聯絡",
  "寄樣試用中",
  "報價談判中",
  "已成交",
  "結單",
  "停止追蹤",
] as const;

export type DevelopmentStatus = (typeof developmentStatuses)[number];
export type CustomerGrade = "A" | "B" | "C";
export type CompletionStatus = "待補資料" | "資料完整";
export type OperationMode = "直營" | "加盟" | "合作" | "混合";

export type CustomerRecord = {
  id: string;
  recordNo: string;
  name: string;
  region: string;
  contactName: string;
  phone: string;
  sampleRequests: string[];
  primaryPhotoPath: string | null;
  notes: string | null;
  address: string | null;
  email: string | null;
  website: string | null;
  customerType: string | null;
  customerSource: string | null;
  assignedSales: string | null;
  developmentStatus: DevelopmentStatus;
  customerGrade: CustomerGrade;
  nextFollowUpDate: string | null;
  completionStatus: CompletionStatus;
  teaSuppliers: string[];
  teaProducts: string[];
  monthlyUsage: string | null;
  hasOem: boolean;
  oemFactoryName: string | null;
  hasDelivery: boolean;
  deliveryVehicleCount: number | null;
  isChain: boolean;
  branchCount: number | null;
  chainRegions: string | null;
  operationMode: OperationMode | null;
  customerPainPoints: string | null;
  longTermStrategy: string | null;
  createdAt: string;
  createdBy: string;
  createdByName: string | null;
  updatedAt: string;
  updatedBy: string | null;
  updatedByName: string | null;
  version: number;
};
