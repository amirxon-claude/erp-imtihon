import axios from "axios";
import { Endpoints } from "../config/endpoints";

export const api = axios.create({
  baseURL: Endpoints.backend_url,
  withCredentials: true,
});

export interface ApiResponse<T> {
  status: boolean;
  message: string;
  data: T;
}

export function getApiErrorMessage(
  error: unknown,
  fallback = "Kutilmagan xatolik yuz berdi",
): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as
      | { error?: { message?: string }; data?: { message?: string }; message?: string }
      | undefined;
    if (error.response?.status === 401) {
      return (
        data?.error?.message ??
        data?.data?.message ??
        "Sessiya tugagan. Iltimos, tizimga qayta kiring."
      );
    }
    return (
      data?.error?.message ??
      data?.data?.message ??
      data?.message ??
      fallback
    );
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export function formatUZS(value: string | number): string {
  const num = Number(value);
  if (!Number.isFinite(num)) return `${value} so'm`;
  return `${Math.round(num)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, " ")} so'm`;
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  return value.slice(0, 10);
}
