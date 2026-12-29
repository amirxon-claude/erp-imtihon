import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Endpoints } from "../../config/endpoints";
import { api, type ApiResponse } from "../../lib/api";
import type {
  IEmployeeListResponse,
  IGroup,
  IGroupFilters,
  IGroupListResponse,
  IGroupPayload,
} from "../../types/group.type";

const GROUPS_QUERY_KEY = ["groups"] as const;

export const useGroups = (filters: IGroupFilters = {}) => {
  return useQuery({
    queryKey: [...GROUPS_QUERY_KEY, filters],
    queryFn: async () => {
      const params: Record<string, string | number> = {
        page: filters.page ?? 1,
        limit: filters.limit ?? 10,
      };
      if (filters.search?.trim()) params.search = filters.search.trim();
      if (filters.branchId) params.branchId = Number(filters.branchId);
      if (filters.courseId) params.courseId = Number(filters.courseId);
      if (filters.days) params.days = filters.days;
      if (filters.status) params.status = filters.status;

      const response = await api.get<ApiResponse<IGroupListResponse>>(
        Endpoints.groups,
        { params },
      );
      return response.data.data;
    },
  });
};

export const useTeachers = () => {
  return useQuery({
    queryKey: ["employees", "teachers"],
    queryFn: async () => {
      const response = await api.get<ApiResponse<IEmployeeListResponse>>(
        Endpoints.employees,
        { params: { role: "TEACHER", page: 1, limit: 100 } },
      );
      return response.data.data.users;
    },
    retry: false,
  });
};

export const useCreateGroup = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: IGroupPayload) => {
      const response = await api.post<ApiResponse<IGroup>>(
        Endpoints.groups,
        payload,
      );
      return response.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: GROUPS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: ["branches"] });
      queryClient.invalidateQueries({ queryKey: ["courses"] });
    },
  });
};

export const useUpdateGroup = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      payload,
    }: {
      id: number;
      payload: Partial<IGroupPayload>;
    }) => {
      const response = await api.put<ApiResponse<IGroup>>(
        `${Endpoints.groups}/${id}`,
        payload,
      );
      return response.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: GROUPS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: ["branches"] });
      queryClient.invalidateQueries({ queryKey: ["courses"] });
    },
  });
};

export const useDeleteGroup = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const response = await api.delete<ApiResponse<{ id: number }>>(
        `${Endpoints.groups}/${id}`,
      );
      return response.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: GROUPS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: ["branches"] });
      queryClient.invalidateQueries({ queryKey: ["courses"] });
    },
  });
};
