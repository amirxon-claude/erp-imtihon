export const COURSE_LEVELS = ["BEGINNER", "INTERMEDIATE", "ADVANCED"] as const;

export type CourseLevel = (typeof COURSE_LEVELS)[number];

export interface ICourseCreateInput {
  name: string;
  description?: string | null;
  durationMonths: number;
  lessonCount?: number;
  price: string | number;
  level?: CourseLevel;
  isActive?: boolean;
}

export type ICourseUpdateInput = Partial<ICourseCreateInput>;

export interface ICourseQuery {
  page: number;
  limit: number;
  search?: string;
  level?: CourseLevel;
  isActive?: boolean;
}
