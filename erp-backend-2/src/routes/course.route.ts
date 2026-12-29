import { Router } from "express";
import CourseController from "../controllers/course.controller.ts";
import AuthMiddleware from "../middlewares/auth.middleware.ts";
import { RoleMiddleware } from "../middlewares/role.middleware.ts";
import {
  allowedManageAcademicRoles,
  allowedViewAcademicRoles,
} from "../config/roles.ts";

const courseRouter = Router();
const courseController = new CourseController();

courseRouter.get(
  "/courses",
  AuthMiddleware,
  RoleMiddleware(allowedViewAcademicRoles),
  courseController.getAll.bind(courseController),
);
courseRouter.get(
  "/courses/:id",
  AuthMiddleware,
  RoleMiddleware(allowedViewAcademicRoles),
  courseController.getById.bind(courseController),
);
courseRouter.post(
  "/courses",
  AuthMiddleware,
  RoleMiddleware(allowedManageAcademicRoles),
  courseController.create.bind(courseController),
);
courseRouter.put(
  "/courses/:id",
  AuthMiddleware,
  RoleMiddleware(allowedManageAcademicRoles),
  courseController.update.bind(courseController),
);
courseRouter.patch(
  "/courses/:id",
  AuthMiddleware,
  RoleMiddleware(allowedManageAcademicRoles),
  courseController.update.bind(courseController),
);
courseRouter.delete(
  "/courses/:id",
  AuthMiddleware,
  RoleMiddleware(allowedManageAcademicRoles),
  courseController.delete.bind(courseController),
);

export default courseRouter;
