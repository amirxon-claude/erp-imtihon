import { or } from "@prisma/orm-postgres/orm-client";
import { db } from "../prisma/db.ts";
import type {
  IBranchCreateInput,
  IBranchQuery,
  IBranchUpdateInput,
} from "../types/branch.type.ts";
import {
  escapeLikePattern,
  isHttpError,
  normalizeOptionalString,
  normalizeRequiredString,
  parseDecimalString,
  throwHttpError,
} from "../utils/http.error.ts";

export class BranchService {
  async getAllService(query: IBranchQuery) {
    const { page, limit, search, isActive } = query;

    let collection = db.orm.public.Branch.where({ deletedAt: null });

    if (isActive !== undefined) {
      collection = collection.where({ isActive });
    }

    const trimmedSearch = search?.trim();
    if (trimmedSearch) {
      const pattern = `%${escapeLikePattern(trimmedSearch)}%`;
      collection = collection.where((b) =>
        or(b.name.ilike(pattern), b.address.ilike(pattern)),
      );
    }

    const [branches, { total }] = await Promise.all([
      collection
        .include("groups", (g) => g.where({ deletedAt: null }).count())
        .orderBy((b) => b.id.desc())
        .offset((page - 1) * limit)
        .limit(limit)
        .all(),
      collection.aggregate((a) => ({ total: a.count() })),
    ]);

    return {
      branches,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getByIdService(id: number) {
    const branch = await db.orm.public.Branch.where({
      id,
      deletedAt: null,
    })
      .include("groups", (g) => g.where({ deletedAt: null }).count())
      .first();

    if (!branch) {
      throwHttpError(404, "Filial topilmadi");
    }

    return branch;
  }

  async createService(rawData: IBranchCreateInput) {
    const name = normalizeRequiredString(rawData?.name, 150, "Filial nomi");
    const address = normalizeRequiredString(rawData?.address, 1000, "Manzil");
    const phone =
      rawData.phone !== undefined
        ? normalizeOptionalString(rawData.phone, 20, "Telefon raqami")
        : null;

    const latitude =
      rawData.latitude !== undefined &&
      rawData.latitude !== null &&
      rawData.latitude !== ""
        ? parseDecimalString(rawData.latitude, "Latitude", {
            scale: 6,
            min: -90,
            max: 90,
          })
        : null;

    const longitude =
      rawData.longitude !== undefined &&
      rawData.longitude !== null &&
      rawData.longitude !== ""
        ? parseDecimalString(rawData.longitude, "Longitude", {
            scale: 6,
            min: -180,
            max: 180,
          })
        : null;

    if (
      rawData.isActive !== undefined &&
      typeof rawData.isActive !== "boolean"
    ) {
      throwHttpError(400, "isActive boolean bo'lishi kerak");
    }

    try {
      const created = await db.orm.public.Branch.create({
        name,
        address,
        phone,
        latitude,
        longitude,
        isActive: rawData.isActive ?? true,
      });
      return { ...created, groups: 0 };
    } catch (error) {
      if (isHttpError(error)) throw error;
      console.error("Branch create error:", error);
      throwHttpError(
        400,
        "Filial yaratishda xatolik yuz berdi",
        error instanceof Error ? error.message : String(error),
      );
    }
  }

  async updateService(id: number, rawData: IBranchUpdateInput) {
    const existing = await db.orm.public.Branch.where({
      id,
      deletedAt: null,
    }).first();

    if (!existing) {
      throwHttpError(404, "Filial topilmadi");
    }

    const payload: {
      name?: string;
      address?: string;
      phone?: string | null;
      latitude?: string | null;
      longitude?: string | null;
      isActive?: boolean;
    } = {};

    if (rawData.name !== undefined) {
      payload.name = normalizeRequiredString(rawData.name, 150, "Filial nomi");
    }
    if (rawData.address !== undefined) {
      payload.address = normalizeRequiredString(
        rawData.address,
        1000,
        "Manzil",
      );
    }
    if (rawData.phone !== undefined) {
      payload.phone = normalizeOptionalString(
        rawData.phone,
        20,
        "Telefon raqami",
      );
    }
    if (rawData.latitude !== undefined) {
      payload.latitude =
        rawData.latitude === null || rawData.latitude === ""
          ? null
          : parseDecimalString(rawData.latitude, "Latitude", {
              scale: 6,
              min: -90,
              max: 90,
            });
    }
    if (rawData.longitude !== undefined) {
      payload.longitude =
        rawData.longitude === null || rawData.longitude === ""
          ? null
          : parseDecimalString(rawData.longitude, "Longitude", {
              scale: 6,
              min: -180,
              max: 180,
            });
    }
    if (rawData.isActive !== undefined) {
      if (typeof rawData.isActive !== "boolean") {
        throwHttpError(400, "isActive boolean bo'lishi kerak");
      }
      payload.isActive = rawData.isActive;
    }

    if (Object.keys(payload).length === 0) {
      throwHttpError(400, "Yangilash uchun kamida bitta maydon yuboring");
    }

    try {
      await db.orm.public.Branch.where({ id, deletedAt: null }).update(payload);
      return await this.getByIdService(id);
    } catch (error) {
      if (isHttpError(error)) throw error;
      console.error("Branch update error:", error);
      throwHttpError(
        400,
        "Filialni yangilashda xatolik yuz berdi",
        error instanceof Error ? error.message : String(error),
      );
    }
  }

  async deleteService(id: number) {
    const existing = await db.orm.public.Branch.where({
      id,
      deletedAt: null,
    }).first();

    if (!existing) {
      throwHttpError(404, "Filial topilmadi");
    }

    const { activeGroups } = await db.orm.public.Group.where({
      branchId: id,
      deletedAt: null,
    }).aggregate((a) => ({ activeGroups: a.count() }));

    if (activeGroups > 0) {
      throwHttpError(
        409,
        `Bu filialga ${activeGroups} ta faol guruh biriktirilgan. Avval guruhlarni o'chiring yoki boshqa filialga o'tkazing`,
      );
    }

    await db.orm.public.Branch.where({ id, deletedAt: null }).update({
      deletedAt: new Date(),
      isActive: false,
    });

    return { id };
  }
}

export default BranchService;
