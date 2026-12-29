import type { NextFunction, Request, Response } from "express";
import { GroupService } from "../services/group.service.ts";
import {
  GROUP_DAYS,
  GROUP_STATUSES,
  type GroupDays,
  type GroupStatus,
} from "../types/group.type.ts";
import {
  parseOptionalPositiveInt,
  parsePagination,
  parsePositiveInt,
  throwHttpError,
} from "../utils/http.error.ts";

export class GroupController {
  private readonly groupService = new GroupService();

  async getAll(req: Request, res: Response, next: NextFunction) {
    try {
      const { page, limit } = parsePagination(
        req.query as Record<string, unknown>,
      );
      const search =
        typeof req.query.search === "string" ? req.query.search : undefined;
      const courseId = parseOptionalPositiveInt(req.query.courseId, "courseId");
      const branchId = parseOptionalPositiveInt(req.query.branchId, "branchId");
      const teacherId = parseOptionalPositiveInt(
        req.query.teacherId,
        "teacherId",
      );

      let days: GroupDays | undefined;
      if (typeof req.query.days === "string" && req.query.days.trim()) {
        const rawDays = req.query.days.trim();
        if (!(GROUP_DAYS as readonly string[]).includes(rawDays)) {
          throwHttpError(
            400,
            `days quyidagilardan biri bo'lishi kerak: ${GROUP_DAYS.join(", ")}`,
          );
        }
        days = rawDays as GroupDays;
      }

      let status: GroupStatus | undefined;
      if (typeof req.query.status === "string" && req.query.status.trim()) {
        const rawStatus = req.query.status.trim();
        if (!(GROUP_STATUSES as readonly string[]).includes(rawStatus)) {
          throwHttpError(
            400,
            `status quyidagilardan biri bo'lishi kerak: ${GROUP_STATUSES.join(", ")}`,
          );
        }
        status = rawStatus as GroupStatus;
      }

      const response = await this.groupService.getAllService({
        page,
        limit,
        search,
        courseId,
        branchId,
        teacherId,
        days,
        status,
      });

      res
        .status(200)
        .json({ status: true, message: "success", data: response });
    } catch (error) {
      next(error);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const id = parsePositiveInt(req.params.id, "id");
      const response = await this.groupService.getByIdService(id);
      res
        .status(200)
        .json({ status: true, message: "success", data: response });
    } catch (error) {
      next(error);
    }
  }

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const response = await this.groupService.createService(req.body ?? {});
      res
        .status(201)
        .json({ status: true, message: "success", data: response });
    } catch (error) {
      next(error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const id = parsePositiveInt(req.params.id, "id");
      const response = await this.groupService.updateService(
        id,
        req.body ?? {},
      );
      res
        .status(200)
        .json({ status: true, message: "success", data: response });
    } catch (error) {
      next(error);
    }
  }

  async delete(req: Request, res: Response, next: NextFunction) {
    try {
      const id = parsePositiveInt(req.params.id, "id");
      const response = await this.groupService.deleteService(id);
      res
        .status(200)
        .json({ status: true, message: "success", data: response });
    } catch (error) {
      next(error);
    }
  }
}

export default GroupController;
