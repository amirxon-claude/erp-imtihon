import type { NextFunction, Request, Response } from "express";
import { CourseService } from "../services/course.service.ts";
import { COURSE_LEVELS, type CourseLevel } from "../types/course.type.ts";
import {
  parseOptionalBoolean,
  parsePagination,
  parsePositiveInt,
  throwHttpError,
} from "../utils/http.error.ts";

export class CourseController {
  private readonly courseService = new CourseService();

  async getAll(req: Request, res: Response, next: NextFunction) {
    try {
      const { page, limit } = parsePagination(
        req.query as Record<string, unknown>,
      );
      const search =
        typeof req.query.search === "string" ? req.query.search : undefined;
      const isActive = parseOptionalBoolean(req.query.isActive);

      let level: CourseLevel | undefined;
      if (typeof req.query.level === "string" && req.query.level.trim()) {
        const rawLevel = req.query.level.trim();
        if (!(COURSE_LEVELS as readonly string[]).includes(rawLevel)) {
          throwHttpError(
            400,
            `level quyidagilardan biri bo'lishi kerak: ${COURSE_LEVELS.join(", ")}`,
          );
        }
        level = rawLevel as CourseLevel;
      }

      const response = await this.courseService.getAllService({
        page,
        limit,
        search,
        level,
        isActive,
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
      const response = await this.courseService.getByIdService(id);
      res
        .status(200)
        .json({ status: true, message: "success", data: response });
    } catch (error) {
      next(error);
    }
  }

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const response = await this.courseService.createService(req.body ?? {});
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
      const response = await this.courseService.updateService(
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
      const response = await this.courseService.deleteService(id);
      res
        .status(200)
        .json({ status: true, message: "success", data: response });
    } catch (error) {
      next(error);
    }
  }
}

export default CourseController;
