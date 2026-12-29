import { Router } from "express";
import BranchController from "../controllers/branch.controller.ts";
import AuthMiddleware from "../middlewares/auth.middleware.ts";
import { RoleMiddleware } from "../middlewares/role.middleware.ts";
import {
  allowedManageAcademicRoles,
  allowedViewAcademicRoles,
} from "../config/roles.ts";

const branchRouter = Router();
const branchController = new BranchController();

branchRouter.get(
  "/branches",
  AuthMiddleware,
  RoleMiddleware(allowedViewAcademicRoles),
  branchController.getAll.bind(branchController),
);
branchRouter.get(
  "/branches/:id",
  AuthMiddleware,
  RoleMiddleware(allowedViewAcademicRoles),
  branchController.getById.bind(branchController),
);
branchRouter.post(
  "/branches",
  AuthMiddleware,
  RoleMiddleware(allowedManageAcademicRoles),
  branchController.create.bind(branchController),
);
branchRouter.put(
  "/branches/:id",
  AuthMiddleware,
  RoleMiddleware(allowedManageAcademicRoles),
  branchController.update.bind(branchController),
);
branchRouter.patch(
  "/branches/:id",
  AuthMiddleware,
  RoleMiddleware(allowedManageAcademicRoles),
  branchController.update.bind(branchController),
);
branchRouter.delete(
  "/branches/:id",
  AuthMiddleware,
  RoleMiddleware(allowedManageAcademicRoles),
  branchController.delete.bind(branchController),
);

export default branchRouter;
