export const sampleRecordStatuses = ["待準備", "已寄出", "已收到", "待回覆", "完成"] as const;

export type SampleRecordStatus = (typeof sampleRecordStatuses)[number];

export type SampleRecordItem = {
  sampleInventoryId: string | null;
  sampleName: string;
  category: string | null;
  quantity: number;
  unit: string | null;
};

export type SampleRecord = {
  id: string;
  customerId: string;
  sampleRequests: string[];
  sampleItems: SampleRecordItem[];
  sentAt: string | null;
  sentBy: string | null;
  sentByName: string | null;
  status: SampleRecordStatus;
  customerFeedback: string | null;
  nextFollowUpDate: string | null;
  note: string | null;
  createdAt: string;
  createdBy: string | null;
  updatedAt: string;
  updatedBy: string | null;
  version: number;
};
