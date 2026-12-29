import { or } from "@prisma/orm-postgres/orm-client";
import { db } from "../prisma/db.ts";
import {
  COURSE_LEVELS,
  type CourseLevel,
  type ICourseCreateInput,
  type ICourseQuery,
  type ICourseUpdateInput,
} from "../types/course.type.ts";
import {
  escapeLikePattern,
  isHttpError,
  isPgUniqueViolation,
  normalizeOptionalString,
  normalizeRequiredString,
  parseDecimalString,
  throwHttpError,
} from "../utils/http.error.ts";

function parseCourseLevel(value: unknown): CourseLevel {
  if (
    typeof value !== "string" ||
    !(COURSE_LEVELS as readonly string[]).includes(value)
  ) {
    throwHttpError(
      400,
      `level quyidagilardan biri bo'lishi kerak: ${COURSE_LEVELS.join(", ")}`,
    );
  }
  return value as CourseLevel;
}

export class CourseService {
  async getAllService(query: ICourseQuery) {
    const { page, limit, search, level, isActive } = query;

    let collection = db.orm.public.Course.where({ deletedAt: null });

    if (isActive !== undefined) {
      collection = collection.where({ isActive });
    }

    if (level) {
      collection = collection.where({ level });
    }

    const trimmedSearch = search?.trim();
    if (trimmedSearch) {
      const pattern = `%${escapeLikePattern(trimmedSearch)}%`;
      collection = collection.where((c) =>
        or(c.name.ilike(pattern), c.description.ilike(pattern)),
      );
    }

    const [courses, { total }] = await Promise.all([
      collection
        .include("groups", (g) => g.where({ deletedAt: null }).count())
        .orderBy((c) => c.id.desc())
        .offset((page - 1) * limit)
        .limit(limit)
        .all(),
      collection.aggregate((a) => ({ total: a.count() })),
    ]);

    return {
      courses,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getByIdService(id: number) {
    const course = await db.orm.public.Course.where({
      id,
      deletedAt: null,
    })
      .include("groups", (g) => g.where({ deletedAt: null }).count())
      .first();

    if (!course) {
      throwHttpError(404, "Kurs topilmadi");
    }

    return course;
  }

  async createService(rawData: ICourseCreateInput) {
    const name = normalizeRequiredString(rawData?.name, 150, "Kurs nomi");
    const description =
      rawData.description !== undefined
        ? normalizeOptionalString(rawData.description, 5000, "Tavsif")
        : null;

    const durationMonths = Number(rawData.durationMonths);
    if (!Number.isInteger(durationMonths) || durationMonths <= 0) {
      throwHttpError(
        400,
        "Kurs davomiyligi (oy) musbat butun son bo'lishi kerak",
      );
    }

    const lessonCount =
      rawData.lessonCount !== undefined && rawData.lessonCount !== null
        ? Number(rawData.lessonCount)
        : 0;
    if (!Number.isInteger(lessonCount) || lessonCount < 0) {
      throwHttpError(400, "Darslar soni manfiy bo'lmagan butun son bo'lishi kerak");
    }

    const price = parseDecimalString(rawData.price, "Kurs narxi", {
      scale: 2,
      min: 0,
    });

    const level =
      rawData.level !== undefined
        ? parseCourseLevel(rawData.level)
        : "BEGINNER";

    if (
      rawData.isActive !== undefined &&
      typeof rawData.isActive !== "boolean"
    ) {
      throwHttpError(400, "isActive boolean bo'lishi kerak");
    }

    const duplicate = await db.orm.public.Course.where({
      name,
      deletedAt: null,
    }).first();
    if (duplicate) {
      throwHttpError(409, "Bunday nomli kurs allaqachon mavjud");
    }

    try {
      const created = await db.orm.public.Course.create({
        name,
        description,
        durationMonths,
        lessonCount,
        price,
        level,
        isActive: rawData.isActive ?? true,
      });
      return { ...created, groups: 0 };
    } catch (error) {
      if (isHttpError(error)) throw error;
      if (isPgUniqueViolation(error)) {
        throwHttpError(409, "Bunday nomli kurs allaqachon mavjud");
      }
      console.error("Course create error:", error);
      throwHttpError(
        400,
        "Kurs yaratishda xatolik yuz berdi",
        error instanceof Error ? error.message : String(error),
      );
    }
  }

  async updateService(id: number, rawData: ICourseUpdateInput) {
    const existing = await db.orm.public.Course.where({
      id,
      deletedAt: null,
    }).first();

    if (!existing) {
      throwHttpError(404, "Kurs topilmadi");
    }

    const payload: {
      name?: string;
      description?: string | null;
      durationMonths?: number;
      lessonCount?: number;
      price?: string;
      level?: CourseLevel;
      isActive?: boolean;
    } = {};

    if (rawData.name !== undefined) {
      const name = normalizeRequiredString(rawData.name, 150, "Kurs nomi");
      if (name !== existing.name) {
        const duplicate = await db.orm.public.Course.where({
          name,
          deletedAt: null,
        }).first();
        if (duplicate && duplicate.id !== id) {
          throwHttpError(409, "Bunday nomli kurs allaqachon mavjud");
        }
      }
      payload.name = name;
    }

    if (rawData.description !== undefined) {
      payload.description = normalizeOptionalString(
        rawData.description,
        5000,
        "Tavsif",
      );
    }

    if (rawData.durationMonths !== undefined) {
      const durationMonths = Number(rawData.durationMonths);
      if (!Number.isInteger(durationMonths) || durationMonths <= 0) {
        throwHttpError(
          400,
          "Kurs davomiyligi (oy) musbat butun son bo'lishi kerak",
        );
      }
      payload.durationMonths = durationMonths;
    }

    if (rawData.lessonCount !== undefined) {
      const lessonCount = Number(rawData.lessonCount);
      if (!Number.isInteger(lessonCount) || lessonCount < 0) {
        throwHttpError(
          400,
          "Darslar soni manfiy bo'lmagan butun son bo'lishi kerak",
        );
      }
      payload.lessonCount = lessonCount;
    }

    if (rawData.price !== undefined) {
      payload.price = parseDecimalString(rawData.price, "Kurs narxi", {
        scale: 2,
        min: 0,
      });
    }

    if (rawData.level !== undefined) {
      payload.level = parseCourseLevel(rawData.level);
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
      await db.orm.public.Course.where({ id, deletedAt: null }).update(payload);
      return await this.getByIdService(id);
    } catch (error) {
      if (isHttpError(error)) throw error;
      if (isPgUniqueViolation(error)) {
        throwHttpError(409, "Bunday nomli kurs allaqachon mavjud");
      }
      console.error("Course update error:", error);
      throwHttpError(
        400,
        "Kursni yangilashda xatolik yuz berdi",
        error instanceof Error ? error.message : String(error),
      );
    }
  }

  async deleteService(id: number) {
    const existing = await db.orm.public.Course.where({
      id,
      deletedAt: null,
    }).first();

    if (!existing) {
      throwHttpError(404, "Kurs topilmadi");
    }

    const { activeGroups } = await db.orm.public.Group.where({
      courseId: id,
      deletedAt: null,
    }).aggregate((a) => ({ activeGroups: a.count() }));

    if (activeGroups > 0) {
      throwHttpError(
        409,
        `Bu kursga ${activeGroups} ta faol guruh biriktirilgan. Avval guruhlarni o'chiring yoki boshqa kursga o'tkazing`,
      );
    }

    await db.orm.public.Course.where({ id, deletedAt: null }).update({
      deletedAt: new Date(),
      isActive: false,
    });

    return { id };
  }
}

export default CourseService;
