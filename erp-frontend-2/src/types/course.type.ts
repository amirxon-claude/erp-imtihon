export type CourseLevel = "BEGINNER" | "INTERMEDIATE" | "ADVANCED";

export interface ICourse {
  id: number;
  name: string;
  description: string | null;
  durationMonths: number;
  lessonCount: number;
  price: string;
  level: CourseLevel;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  groups: number;
}

export interface ICoursePayload {
  name: string;
  description?: string | null;
  durationMonths: number;
  lessonCount?: number;
  price: number;
  level: CourseLevel;
  isActive?: boolean;
}

export interface ICourseListResponse {
  courses: ICourse[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ICourseFilters {
  page?: number;
  limit?: number;
  search?: string;
  level?: string;
  isActive?: string;
}
