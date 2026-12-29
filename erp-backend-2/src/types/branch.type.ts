export interface IBranchCreateInput {
  name: string;
  address: string;
  phone?: string | null;
  latitude?: string | number | null;
  longitude?: string | number | null;
  isActive?: boolean;
}

export type IBranchUpdateInput = Partial<IBranchCreateInput>;

export interface IBranchQuery {
  page: number;
  limit: number;
  search?: string;
  isActive?: boolean;
}
