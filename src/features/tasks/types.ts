export type CustomerTask = {
  id: string;
  customerId: string;
  taskType: string;
  title: string;
  startDate: string | null;
  dueDate: string | null;
  status: string;
  assignedTo: string | null;
  note: string | null;
  createdAt: string;
  createdBy: string | null;
  updatedAt: string;
  updatedBy: string | null;
  version: number;
};
