// Faqat development uchun: namuna filiallar, kurslar va guruhlarni yaratadi.
// Ishga tushirish: npx tsx src/seeds/demo-erp.seeds.ts
import "../config/env.ts";
import { db } from "../prisma/db.ts";

if (process.env.NODE_ENV === "production") {
  throw new Error("Demo seed production'da ishlatilmaydi");
}

const branchData = [
  {
    name: "Chilonzor filiali",
    address: "Toshkent sh., Qatortol ko'chasi, 28",
    phone: "+998712000101",
    latitude: "41.285610",
    longitude: "69.203920",
    isActive: true,
  },
  {
    name: "Yunusobod filiali",
    address: "Toshkent sh., Amir Temur shoh ko'chasi, 108",
    phone: "+998712000102",
    latitude: "41.351410",
    longitude: "69.288950",
    isActive: true,
  },
  {
    name: "Sergeli filiali",
    address: "Toshkent sh., Yangi Sergeli yo'li, 14",
    phone: "+998712000103",
    latitude: "41.224810",
    longitude: "69.222530",
    isActive: true,
  },
];

const branches = [];
for (const item of branchData) {
  let existing = await db.orm.public.Branch.where({
    name: item.name,
    deletedAt: null,
  }).first();
  if (!existing) {
    existing = await db.orm.public.Branch.create(item);
  }
  branches.push(existing);
}

const courseData = [
  {
    name: "Fullstack (Node.js + React)",
    description: "TypeScript, Express, PostgreSQL, React va zamonaviy web dasturlash kursi.",
    durationMonths: 9,
    lessonCount: 108,
    price: "1500000.00",
    level: "INTERMEDIATE",
    isActive: true,
  },
  {
    name: "Frontend (React + TypeScript)",
    description: "HTML, CSS, Tailwind, JavaScript, TypeScript va React asoslari.",
    durationMonths: 6,
    lessonCount: 72,
    price: "1200000.00",
    level: "BEGINNER",
    isActive: true,
  },
  {
    name: "Python Backend",
    description: "Python, Django/FastAPI, SQL va REST API yaratish bo'yicha chuqurlashtirilgan kurs.",
    durationMonths: 7,
    lessonCount: 84,
    price: "1400000.00",
    level: "INTERMEDIATE",
    isActive: true,
  },
  {
    name: "UI/UX & Grafik Dizayn",
    description: "Figma, dizayn tizimlari va brending asoslari.",
    durationMonths: 5,
    lessonCount: 60,
    price: "1100000.00",
    level: "BEGINNER",
    isActive: true,
  },
];

const courses = [];
for (const item of courseData) {
  let existing = await db.orm.public.Course.where({
    name: item.name,
    deletedAt: null,
  }).first();
  if (!existing) {
    existing = await db.orm.public.Course.create(item);
  }
  courses.push(existing);
}

const teachers = await db.orm.public.Employee.where({
  role: "TEACHER",
  deletedAt: null,
})
  .orderBy((t) => t.id.asc())
  .all();

const groupData = [
  {
    name: "Fullstack FN-14",
    courseId: courses[0]!.id,
    branchId: branches[0]!.id,
    teacherId: teachers[0]?.id ?? null,
    room: "A-204",
    days: "ODD",
    startTime: "09:00",
    endTime: "11:00",
    startDate: "2026-09-01",
    endDate: "2027-06-01",
    maxStudents: 20,
    status: "ACTIVE",
  },
  {
    name: "Frontend F-21",
    courseId: courses[1]!.id,
    branchId: branches[1]!.id,
    teacherId: teachers[1]?.id ?? null,
    room: "B-108",
    days: "EVEN",
    startTime: "14:00",
    endTime: "16:00",
    startDate: "2026-10-15",
    endDate: "2027-04-15",
    maxStudents: 18,
    status: "ACTIVE",
  },
  {
    name: "Python N-09",
    courseId: courses[2]!.id,
    branchId: branches[0]!.id,
    teacherId: teachers[2]?.id ?? null,
    room: "C-301",
    days: "ODD",
    startTime: "18:30",
    endTime: "20:30",
    startDate: "2027-01-10",
    endDate: "2027-08-10",
    maxStudents: 22,
    status: "NEW",
  },
  {
    name: "UI/UX Design D-05",
    courseId: courses[3]!.id,
    branchId: branches[2]!.id,
    teacherId: teachers[3]?.id ?? null,
    room: "D-102",
    days: "WEEKEND",
    startTime: "10:00",
    endTime: "13:00",
    startDate: "2026-11-01",
    endDate: "2027-04-01",
    maxStudents: 16,
    status: "PAUSED",
  },
];

for (const item of groupData) {
  const existing = await db.orm.public.Group.where({
    name: item.name,
    deletedAt: null,
  }).first();
  if (!existing) {
    await db.orm.public.Group.create(item);
  }
}

console.log(
  `Demo seed tayyor: ${branches.length} ta filial, ${courses.length} ta kurs, ${groupData.length} ta guruh.`,
);
await db.close();
