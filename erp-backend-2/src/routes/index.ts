import authEmployeesRouter from "./auth.employees.route.ts";
import authStudentRouter from "./auth.student.route.ts";
import branchRouter from "./branch.route.ts";
import courseRouter from "./course.route.ts";
import employeerRouter from "./employeer.route.ts";
import groupRouter from "./group.route.ts";

export const Routes = () => [
  authEmployeesRouter,
  authStudentRouter,
  employeerRouter,
  branchRouter,
  courseRouter,
  groupRouter,
];
