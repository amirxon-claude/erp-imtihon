import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Endpoints } from "../../config/endpoints";
import { api, type ApiResponse } from "../../lib/api";
import type {
  IBranch,
  IBranchFilters,
  IBranchListResponse,
  IBranchPayload,
} from "../../types/branch.type";

const BRANCHES_QUERY_KEY = ["branches"] as const;

export const useBranches = (filters: IBranchFilters = {}) => {
  return useQuery({
    queryKey: [...BRANCHES_QUERY_KEY, filters],
    queryFn: async () => {
      const params: Record<string, string | number> = {
        page: filters.page ?? 1,
        limit: filters.limit ?? 10,
      };
      if (filters.search?.trim()) params.search = filters.search.trim();
      if (filters.isActive === "true" || filters.isActive === "false") {
        params.isActive = filters.isActive;
      }

      const response = await api.get<ApiResponse<IBranchListResponse>>(
        Endpoints.branches,
        { params },
      );
      return response.data.data;
    },
  });
};

export const useCreateBranch = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: IBranchPayload) => {
      const response = await api.post<ApiResponse<IBranch>>(
        Endpoints.branches,
        payload,
      );
      return response.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: BRANCHES_QUERY_KEY });
    },
  });
};

export const useUpdateBranch = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      payload,
    }: {
      id: number;
      payload: Partial<IBranchPayload>;
    }) => {
      const response = await api.put<ApiResponse<IBranch>>(
        `${Endpoints.branches}/${id}`,
        payload,
      );
      return response.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: BRANCHES_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: ["groups"] });
    },
  });
};

export const useDeleteBranch = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const response = await api.delete<ApiResponse<{ id: number }>>(
        `${Endpoints.branches}/${id}`,
      );
      return response.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: BRANCHES_QUERY_KEY });
    },
  });
};
