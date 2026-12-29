export interface IBranch {
  id: number;
  name: string;
  address: string;
  phone: string | null;
  latitude: string | null;
  longitude: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  groups: number;
}

export interface IBranchPayload {
  name: string;
  address: string;
  phone?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  isActive?: boolean;
}

export interface IBranchListResponse {
  branches: IBranch[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface IBranchFilters {
  page?: number;
  limit?: number;
  search?: string;
  isActive?: string;
}
