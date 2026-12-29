import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Endpoints } from "../../config/endpoints";
import { api, type ApiResponse } from "../../lib/api";
import type {
  ICourse,
  ICourseFilters,
  ICourseListResponse,
  ICoursePayload,
} from "../../types/course.type";

const COURSES_QUERY_KEY = ["courses"] as const;

export const useCourses = (filters: ICourseFilters = {}) => {
  return useQuery({
    queryKey: [...COURSES_QUERY_KEY, filters],
    queryFn: async () => {
      const params: Record<string, string | number> = {
        page: filters.page ?? 1,
        limit: filters.limit ?? 10,
      };
      if (filters.search?.trim()) params.search = filters.search.trim();
      if (filters.level) params.level = filters.level;
      if (filters.isActive === "true" || filters.isActive === "false") {
        params.isActive = filters.isActive;
      }

      const response = await api.get<ApiResponse<ICourseListResponse>>(
        Endpoints.courses,
        { params },
      );
      return response.data.data;
    },
  });
};

export const useCreateCourse = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: ICoursePayload) => {
      const response = await api.post<ApiResponse<ICourse>>(
        Endpoints.courses,
        payload,
      );
      return response.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: COURSES_QUERY_KEY });
    },
  });
};

export const useUpdateCourse = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      payload,
    }: {
      id: number;
      payload: Partial<ICoursePayload>;
    }) => {
      const response = await api.put<ApiResponse<ICourse>>(
        `${Endpoints.courses}/${id}`,
        payload,
      );
      return response.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: COURSES_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: ["groups"] });
    },
  });
};

export const useDeleteCourse = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const response = await api.delete<ApiResponse<{ id: number }>>(
        `${Endpoints.courses}/${id}`,
      );
      return response.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: COURSES_QUERY_KEY });
    },
  });
};
