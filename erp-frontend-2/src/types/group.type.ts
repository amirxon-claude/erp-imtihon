export type GroupDays = "ODD" | "EVEN" | "DAILY" | "WEEKEND";

export type GroupStatus =
  | "NEW"
  | "ACTIVE"
  | "COMPLETED"
  | "PAUSED"
  | "CANCELLED";

export interface IGroupCourseSummary {
  id: number;
  name: string;
  durationMonths: number;
  price: string;
  level: string;
  isActive: boolean;
}

export interface IGroupBranchSummary {
  id: number;
  name: string;
  address: string;
  isActive: boolean;
}

export interface IGroupTeacherSummary {
  id: number;
  fullName: string;
  username: string;
  phone_number: string;
  role: string;
  specialization: string | null;
  avatarUrl: string | null;
}

export interface IGroup {
  id: number;
  name: string;
  courseId: number;
  branchId: number;
  teacherId: number | null;
  room: string | null;
  days: GroupDays;
  startTime: string;
  endTime: string;
  startDate: string;
  endDate: string | null;
  maxStudents: number;
  status: GroupStatus;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  course: IGroupCourseSummary;
  branch: IGroupBranchSummary;
  teacher: IGroupTeacherSummary | null;
}

export interface IGroupPayload {
  name: string;
  courseId: number;
  branchId: number;
  teacherId?: number | null;
  room?: string | null;
  days: GroupDays;
  startTime: string;
  endTime: string;
  startDate: string;
  endDate?: string | null;
  maxStudents: number;
  status: GroupStatus;
}

export interface IGroupListResponse {
  groups: IGroup[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface IGroupFilters {
  page?: number;
  limit?: number;
  search?: string;
  branchId?: string;
  courseId?: string;
  days?: string;
  status?: string;
}

export interface IEmployeeListItem {
  id: number;
  fullName: string;
  username: string;
  role: string;
  position: string;
  baseSalary: string;
  hireDate: string;
  email: string | null;
}

export interface IEmployeeListResponse {
  users: IEmployeeListItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
