export function throwHttpError(
  status_code: number,
  message: string,
  details?: unknown,
): never {
  throw {
    status: false,
    status_code,
    error: {
      message,
      ...(details !== undefined ? { details } : {}),
    },
  };
}

export function isHttpError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "status_code" in error &&
    typeof (error as { status_code: unknown }).status_code === "number"
  );
}

export function parsePositiveInt(value: unknown, fieldName: string): number {
  const num = Number(value);
  if (!Number.isInteger(num) || num <= 0) {
    throwHttpError(400, `${fieldName} musbat butun son bo'lishi kerak`);
  }
  return num;
}

export function parseOptionalPositiveInt(
  value: unknown,
  fieldName: string,
): number | undefined {
  if (value === undefined || value === null || value === "") {
    return undefined;
  }
  return parsePositiveInt(value, fieldName);
}

export function parsePagination(query: Record<string, unknown>) {
  const page = Math.max(1, Math.trunc(Number(query.page)) || 1);
  const limit = Math.min(100, Math.max(1, Math.trunc(Number(query.limit)) || 10));
  return { page, limit };
}

export function parseOptionalBoolean(value: unknown): boolean | undefined {
  if (value === undefined || value === null || value === "") return undefined;
  if (typeof value === "boolean") return value;
  const normalized = String(value).trim().toLowerCase();
  if (normalized === "true" || normalized === "1") return true;
  if (normalized === "false" || normalized === "0") return false;
  return undefined;
}

export function parseDecimalString(
  value: unknown,
  fieldName: string,
  options: { scale: number; min?: number; max?: number },
): string {
  const num = Number(value);
  if (
    value === "" ||
    value === null ||
    value === undefined ||
    !Number.isFinite(num)
  ) {
    throwHttpError(400, `${fieldName} to'g'ri son bo'lishi kerak`);
  }
  if (options.min !== undefined && num < options.min) {
    throwHttpError(
      400,
      `${fieldName} kamida ${options.min} bo'lishi kerak`,
    );
  }
  if (options.max !== undefined && num > options.max) {
    throwHttpError(
      400,
      `${fieldName} ko'pi bilan ${options.max} bo'lishi kerak`,
    );
  }
  return num.toFixed(options.scale);
}

export function normalizeOptionalString(
  value: unknown,
  maxLength: number,
  fieldName: string,
): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value !== "string") {
    throwHttpError(400, `${fieldName} matn bo'lishi kerak`);
  }
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (trimmed.length > maxLength) {
    throwHttpError(
      400,
      `${fieldName} ${maxLength} ta belgidan oshmasligi kerak`,
    );
  }
  return trimmed;
}

export function normalizeRequiredString(
  value: unknown,
  maxLength: number,
  fieldName: string,
): string {
  if (typeof value !== "string") {
    throwHttpError(400, `${fieldName} kiritilishi shart`);
  }
  const trimmed = value.trim();
  if (!trimmed) {
    throwHttpError(400, `${fieldName} bo'sh bo'lmasligi kerak`);
  }
  if (trimmed.length > maxLength) {
    throwHttpError(
      400,
      `${fieldName} ${maxLength} ta belgidan oshmasligi kerak`,
    );
  }
  return trimmed;
}

export function isValidTimeString(value: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

export function isValidDateString(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function isPgUniqueViolation(error: unknown): boolean {
  if (typeof error !== "object" || error === null) return false;
  const maybeErr = error as { code?: unknown; cause?: { code?: unknown } };
  return maybeErr.code === "23505" || maybeErr.cause?.code === "23505";
}

export function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, "\\$&");
}
