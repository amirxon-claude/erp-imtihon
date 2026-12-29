import type { NextFunction, Request, Response } from "express";
import { BranchService } from "../services/branch.service.ts";
import {
  parseOptionalBoolean,
  parsePagination,
  parsePositiveInt,
} from "../utils/http.error.ts";

export class BranchController {
  private readonly branchService = new BranchService();

  async getAll(req: Request, res: Response, next: NextFunction) {
    try {
      const { page, limit } = parsePagination(
        req.query as Record<string, unknown>,
      );
      const search =
        typeof req.query.search === "string" ? req.query.search : undefined;
      const isActive = parseOptionalBoolean(req.query.isActive);

      const response = await this.branchService.getAllService({
        page,
        limit,
        search,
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
      const response = await this.branchService.getByIdService(id);
      res
        .status(200)
        .json({ status: true, message: "success", data: response });
    } catch (error) {
      next(error);
    }
  }

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const response = await this.branchService.createService(req.body ?? {});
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
      const response = await this.branchService.updateService(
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
      const response = await this.branchService.deleteService(id);
      res
        .status(200)
        .json({ status: true, message: "success", data: response });
    } catch (error) {
      next(error);
    }
  }
}

export default BranchController;
