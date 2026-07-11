export const quotationStatuses = ["待回覆", "議價中", "已成交", "未成交"] as const;

export type QuotationStatus = (typeof quotationStatuses)[number];

export type QuotationItem = {
  id: string;
  quotationId: string;
  productImagePath: string | null;
  productName: string;
  specification: string | null;
  unit: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
  sortOrder: number;
  note: string | null;
  version: number;
};

export type Quotation = {
  id: string;
  customerId: string;
  quotationNo: string;
  quoteDate: string;
  status: QuotationStatus;
  quotationAttachmentPath: string | null;
  note: string | null;
  createdAt: string;
  createdBy: string | null;
  updatedAt: string;
  updatedBy: string | null;
  version: number;
  items: QuotationItem[];
  totalAmount: number;
};
