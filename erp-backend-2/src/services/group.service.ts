import { or } from "@prisma/orm-postgres/orm-client";
import { db } from "../prisma/db.ts";
import {
  GROUP_DAYS,
  GROUP_STATUSES,
  type GroupDays,
  type GroupStatus,
  type IGroupCreateInput,
  type IGroupQuery,
  type IGroupUpdateInput,
} from "../types/group.type.ts";
import {
  escapeLikePattern,
  isHttpError,
  isValidDateString,
  isValidTimeString,
  normalizeOptionalString,
  normalizeRequiredString,
  parsePositiveInt,
  throwHttpError,
} from "../utils/http.error.ts";

function parseGroupDays(value: unknown): GroupDays {
  if (
    typeof value !== "string" ||
    !(GROUP_DAYS as readonly string[]).includes(value)
  ) {
    throwHttpError(
      400,
      `days quyidagilardan biri bo'lishi kerak: ${GROUP_DAYS.join(", ")}`,
    );
  }
  return value as GroupDays;
}

function parseGroupStatus(value: unknown): GroupStatus {
  if (
    typeof value !== "string" ||
    !(GROUP_STATUSES as readonly string[]).includes(value)
  ) {
    throwHttpError(
      400,
      `status quyidagilardan biri bo'lishi kerak: ${GROUP_STATUSES.join(", ")}`,
    );
  }
  return value as GroupStatus;
}

function parseTimeField(value: unknown, fieldName: string): string {
  const str = normalizeRequiredString(value, 5, fieldName);
  if (!isValidTimeString(str)) {
    throwHttpError(400, `${fieldName} HH:MM formatida bo'lishi kerak`);
  }
  return str;
}

function parseDateField(value: unknown, fieldName: string): string {
  const str = normalizeRequiredString(value, 10, fieldName);
  if (!isValidDateString(str)) {
    throwHttpError(400, `${fieldName} YYYY-MM-DD formatida bo'lishi kerak`);
  }
  return str;
}

export class GroupService {
  private buildBaseQuery() {
    return db.orm.public.Group.where({ deletedAt: null })
      .include("course", (c) =>
        c.select("id", "name", "durationMonths", "price", "level", "isActive"),
      )
      .include("branch", (b) => b.select("id", "name", "address", "isActive"))
      .include("teacher", (t) =>
        t.select(
          "id",
          "fullName",
          "username",
          "phone_number",
          "role",
          "specialization",
          "avatarUrl",
        ),
      );
  }

  private async ensureCourseExists(courseId: number) {
    const course = await db.orm.public.Course.where({
      id: courseId,
      deletedAt: null,
    }).first();
    if (!course) {
      throwHttpError(404, "Tanlangan kurs topilmadi");
    }
    return course;
  }

  private async ensureBranchExists(branchId: number) {
    const branch = await db.orm.public.Branch.where({
      id: branchId,
      deletedAt: null,
    }).first();
    if (!branch) {
      throwHttpError(404, "Tanlangan filial topilmadi");
    }
    return branch;
  }

  private async ensureTeacherExists(teacherId: number) {
    const teacher = await db.orm.public.Employee.where({
      id: teacherId,
      deletedAt: null,
    }).first();
    if (!teacher) {
      throwHttpError(404, "Tanlangan o'qituvchi (xodim) topilmadi");
    }
    return teacher;
  }

  async getAllService(query: IGroupQuery) {
    const {
      page,
      limit,
      search,
      courseId,
      branchId,
      teacherId,
      days,
      status,
    } = query;

    let countCollection = db.orm.public.Group.where({ deletedAt: null });
    let listCollection = this.buildBaseQuery();

    if (courseId !== undefined) {
      countCollection = countCollection.where({ courseId });
      listCollection = listCollection.where({ courseId });
    }
    if (branchId !== undefined) {
      countCollection = countCollection.where({ branchId });
      listCollection = listCollection.where({ branchId });
    }
    if (teacherId !== undefined) {
      countCollection = countCollection.where({ teacherId });
      listCollection = listCollection.where({ teacherId });
    }
    if (days) {
      countCollection = countCollection.where({ days });
      listCollection = listCollection.where({ days });
    }
    if (status) {
      countCollection = countCollection.where({ status });
      listCollection = listCollection.where({ status });
    }

    const trimmedSearch = search?.trim();
    if (trimmedSearch) {
      const pattern = `%${escapeLikePattern(trimmedSearch)}%`;
      countCollection = countCollection.where((g) =>
        or(g.name.ilike(pattern), g.room.ilike(pattern)),
      );
      listCollection = listCollection.where((g) =>
        or(g.name.ilike(pattern), g.room.ilike(pattern)),
      );
    }

    const [groups, { total }] = await Promise.all([
      listCollection
        .orderBy((g) => g.id.desc())
        .offset((page - 1) * limit)
        .limit(limit)
        .all(),
      countCollection.aggregate((a) => ({ total: a.count() })),
    ]);

    return {
      groups,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getByIdService(id: number) {
    const group = await this.buildBaseQuery().where({ id }).first();

    if (!group) {
      throwHttpError(404, "Guruh topilmadi");
    }

    return group;
  }

  async createService(rawData: IGroupCreateInput) {
    const name = normalizeRequiredString(rawData?.name, 150, "Guruh nomi");
    const courseId = parsePositiveInt(rawData.courseId, "courseId");
    const branchId = parsePositiveInt(rawData.branchId, "branchId");

    const teacherId =
      rawData.teacherId !== undefined &&
      rawData.teacherId !== null &&
      String(rawData.teacherId) !== ""
        ? parsePositiveInt(rawData.teacherId, "teacherId")
        : null;

    const room =
      rawData.room !== undefined
        ? normalizeOptionalString(rawData.room, 50, "Xona")
        : null;

    const days =
      rawData.days !== undefined ? parseGroupDays(rawData.days) : "ODD";

    const startTime = parseTimeField(rawData.startTime, "Boshlanish vaqti");
    const endTime = parseTimeField(rawData.endTime, "Tugash vaqti");
    if (startTime >= endTime) {
      throwHttpError(
        400,
        "Tugash vaqti boshlanish vaqtidan kechroq bo'lishi kerak",
      );
    }

    const startDate = parseDateField(rawData.startDate, "Boshlanish sanasi");
    const endDate =
      rawData.endDate !== undefined &&
      rawData.endDate !== null &&
      rawData.endDate !== ""
        ? parseDateField(rawData.endDate, "Tugash sanasi")
        : null;
    if (endDate && endDate < startDate) {
      throwHttpError(
        400,
        "Tugash sanasi boshlanish sanasidan oldin bo'lmasligi kerak",
      );
    }

    const maxStudents =
      rawData.maxStudents !== undefined && rawData.maxStudents !== null
        ? parsePositiveInt(rawData.maxStudents, "Maksimal talabalar soni")
        : 20;

    const status =
      rawData.status !== undefined ? parseGroupStatus(rawData.status) : "NEW";

    await Promise.all([
      this.ensureCourseExists(courseId),
      this.ensureBranchExists(branchId),
      teacherId !== null ? this.ensureTeacherExists(teacherId) : Promise.resolve(),
    ]);

    try {
      const created = await db.orm.public.Group.create({
        name,
        courseId,
        branchId,
        teacherId,
        room,
        days,
        startTime,
        endTime,
        startDate,
        endDate,
        maxStudents,
        status,
      });

      return await this.getByIdService(created.id);
    } catch (error) {
      if (isHttpError(error)) throw error;
      console.error("Group create error:", error);
      throwHttpError(
        400,
        "Guruh yaratishda xatolik yuz berdi",
        error instanceof Error ? error.message : String(error),
      );
    }
  }

  async updateService(id: number, rawData: IGroupUpdateInput) {
    const existing = await db.orm.public.Group.where({
      id,
      deletedAt: null,
    }).first();

    if (!existing) {
      throwHttpError(404, "Guruh topilmadi");
    }

    const payload: {
      name?: string;
      courseId?: number;
      branchId?: number;
      teacherId?: number | null;
      room?: string | null;
      days?: GroupDays;
      startTime?: string;
      endTime?: string;
      startDate?: string;
      endDate?: string | null;
      maxStudents?: number;
      status?: GroupStatus;
    } = {};

    const checks: Promise<unknown>[] = [];

    if (rawData.name !== undefined) {
      payload.name = normalizeRequiredString(rawData.name, 150, "Guruh nomi");
    }
    if (rawData.courseId !== undefined) {
      const courseId = parsePositiveInt(rawData.courseId, "courseId");
      payload.courseId = courseId;
      checks.push(this.ensureCourseExists(courseId));
    }
    if (rawData.branchId !== undefined) {
      const branchId = parsePositiveInt(rawData.branchId, "branchId");
      payload.branchId = branchId;
      checks.push(this.ensureBranchExists(branchId));
    }
    if (rawData.teacherId !== undefined) {
      if (rawData.teacherId === null || String(rawData.teacherId) === "") {
        payload.teacherId = null;
      } else {
        const teacherId = parsePositiveInt(rawData.teacherId, "teacherId");
        payload.teacherId = teacherId;
        checks.push(this.ensureTeacherExists(teacherId));
      }
    }
    if (rawData.room !== undefined) {
      payload.room = normalizeOptionalString(rawData.room, 50, "Xona");
    }
    if (rawData.days !== undefined) {
      payload.days = parseGroupDays(rawData.days);
    }

    const nextStartTime =
      rawData.startTime !== undefined
        ? parseTimeField(rawData.startTime, "Boshlanish vaqti")
        : existing.startTime;
    const nextEndTime =
      rawData.endTime !== undefined
        ? parseTimeField(rawData.endTime, "Tugash vaqti")
        : existing.endTime;

    if (rawData.startTime !== undefined) payload.startTime = nextStartTime;
    if (rawData.endTime !== undefined) payload.endTime = nextEndTime;

    if (nextStartTime >= nextEndTime) {
      throwHttpError(
        400,
        "Tugash vaqti boshlanish vaqtidan kechroq bo'lishi kerak",
      );
    }

    const nextStartDate =
      rawData.startDate !== undefined
        ? parseDateField(rawData.startDate, "Boshlanish sanasi")
        : existing.startDate;
    const nextEndDate =
      rawData.endDate !== undefined
        ? rawData.endDate === null || rawData.endDate === ""
          ? null
          : parseDateField(rawData.endDate, "Tugash sanasi")
        : existing.endDate;

    if (rawData.startDate !== undefined) payload.startDate = nextStartDate;
    if (rawData.endDate !== undefined) payload.endDate = nextEndDate;

    if (nextEndDate && nextEndDate < nextStartDate) {
      throwHttpError(
        400,
        "Tugash sanasi boshlanish sanasidan oldin bo'lmasligi kerak",
      );
    }

    if (rawData.maxStudents !== undefined) {
      payload.maxStudents = parsePositiveInt(
        rawData.maxStudents,
        "Maksimal talabalar soni",
      );
    }
    if (rawData.status !== undefined) {
      payload.status = parseGroupStatus(rawData.status);
    }

    if (Object.keys(payload).length === 0) {
      throwHttpError(400, "Yangilash uchun kamida bitta maydon yuboring");
    }

    await Promise.all(checks);

    try {
      await db.orm.public.Group.where({ id, deletedAt: null }).update(payload);
      return await this.getByIdService(id);
    } catch (error) {
      if (isHttpError(error)) throw error;
      console.error("Group update error:", error);
      throwHttpError(
        400,
        "Guruhni yangilashda xatolik yuz berdi",
        error instanceof Error ? error.message : String(error),
      );
    }
  }

  async deleteService(id: number) {
    const existing = await db.orm.public.Group.where({
      id,
      deletedAt: null,
    }).first();

    if (!existing) {
      throwHttpError(404, "Guruh topilmadi");
    }

    await db.orm.public.Group.where({ id, deletedAt: null }).update({
      deletedAt: new Date(),
    });

    return { id };
  }
}

export default GroupService;
