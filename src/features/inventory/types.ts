export type SampleInventoryItem = {
  id: string;
  sampleName: string;
  category: string;
  quantity: number;
  unit: string;
  storageLocation: string | null;
  note: string | null;
  createdAt: string;
  createdBy: string | null;
  updatedAt: string;
  updatedBy: string | null;
  version: number;
};
