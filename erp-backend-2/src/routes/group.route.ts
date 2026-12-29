import { Router } from "express";
import GroupController from "../controllers/group.controller.ts";
import AuthMiddleware from "../middlewares/auth.middleware.ts";
import { RoleMiddleware } from "../middlewares/role.middleware.ts";
import {
  allowedManageAcademicRoles,
  allowedViewAcademicRoles,
} from "../config/roles.ts";

const groupRouter = Router();
const groupController = new GroupController();

groupRouter.get(
  "/groups",
  AuthMiddleware,
  RoleMiddleware(allowedViewAcademicRoles),
  groupController.getAll.bind(groupController),
);
groupRouter.get(
  "/groups/:id",
  AuthMiddleware,
  RoleMiddleware(allowedViewAcademicRoles),
  groupController.getById.bind(groupController),
);
groupRouter.post(
  "/groups",
  AuthMiddleware,
  RoleMiddleware(allowedManageAcademicRoles),
  groupController.create.bind(groupController),
);
groupRouter.put(
  "/groups/:id",
  AuthMiddleware,
  RoleMiddleware(allowedManageAcademicRoles),
  groupController.update.bind(groupController),
);
groupRouter.patch(
  "/groups/:id",
  AuthMiddleware,
  RoleMiddleware(allowedManageAcademicRoles),
  groupController.update.bind(groupController),
);
groupRouter.delete(
  "/groups/:id",
  AuthMiddleware,
  RoleMiddleware(allowedManageAcademicRoles),
  groupController.delete.bind(groupController),
);

export default groupRouter;
