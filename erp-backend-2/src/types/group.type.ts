export const GROUP_DAYS = ["ODD", "EVEN", "DAILY", "WEEKEND"] as const;
export type GroupDays = (typeof GROUP_DAYS)[number];

export const GROUP_STATUSES = [
  "NEW",
  "ACTIVE",
  "COMPLETED",
  "PAUSED",
  "CANCELLED",
] as const;
export type GroupStatus = (typeof GROUP_STATUSES)[number];

export interface IGroupCreateInput {
  name: string;
  courseId: number;
  branchId: number;
  teacherId?: number | null;
  room?: string | null;
  days?: GroupDays;
  startTime: string;
  endTime: string;
  startDate: string;
  endDate?: string | null;
  maxStudents?: number;
  status?: GroupStatus;
}

export type IGroupUpdateInput = Partial<IGroupCreateInput>;

export interface IGroupQuery {
  page: number;
  limit: number;
  search?: string;
  courseId?: number;
  branchId?: number;
  teacherId?: number;
  days?: GroupDays;
  status?: GroupStatus;
}
