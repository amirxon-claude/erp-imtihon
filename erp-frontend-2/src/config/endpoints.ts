export const Endpoints = {
  backend_url: import.meta.env.VITE_BACKEND_URL,
  auth: {
    login: "/auth/employees/login",
    me: "/employees/me",
  },
  branches: "/branches",
  courses: "/courses",
  groups: "/groups",
  employees: "/employees",
};
