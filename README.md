# EduCore ERP — 9-oy 12-dars Imtihon

Ushbu repository da ERP loyihasining **`branches`**, **`courses`** va **`groups`** modullari **backend** hamda **frontend** qismlari bilan to'liq bajarilgan.

## Tuzilishi

- `erp-backend-2/` — Express 5, TypeScript 7, Prisma 8 (`@prisma/orm-postgres`), PostgreSQL
- `erp-frontend-2/` — React 19, TypeScript, Vite 8, Tailwind CSS 4, TanStack Query, Axios

## Bajarilgan modullar

### Backend (`/api/v1`)
- **Branches (`/branches`)**: `GET`, `GET /:id`, `POST`, `PUT/PATCH /:id`, `DELETE /:id` (pagination, qidiruv, `isActive` filtri, guruhlar soni, faol guruh bo'lsa o'chirishdan `409` himoya)
- **Courses (`/courses`)**: `GET`, `GET /:id`, `POST`, `PUT/PATCH /:id`, `DELETE /:id` (pagination, qidiruv, `level` va `isActive` filtrlari, duplicate nom va faol guruh bo'lsa `409` himoya)
- **Groups (`/groups`)**: `GET`, `GET /:id`, `POST`, `PUT/PATCH /:id`, `DELETE /:id` (pagination, qidiruv, `branchId`, `courseId`, `teacherId`, `days`, `status` filtrlari; `course`, `branch`, `teacher` eager-load)

### Frontend
- **Filiallar (`/branches`)** — KPI kartalar, qidiruv/filtr, Google Maps havola, holat almashtirish, CRUD modallar, pagination
- **Kurslar (`/courses`)** — KPI kartalar, qidiruv/daraja/holat filtrlari, UZS narx formatlash, CRUD modallar, pagination
- **Guruhlar (`/groups`)** — KPI kartalar, qidiruv va 4 ta filtr, backenddan kurs/filial/o'qituvchi tanlab CRUD, pagination

## Ishga tushirish

### 1. Backend
```bash
cd erp-backend-2
cp .env.example .env   # DATABASE_URL, JWT_* va SUPERADMIN* qiymatlarini kiriting
npm install
docker compose up -d db
npm run contract:emit
npm run db:init        # mavjud baza bo'lsa: npm run db:update
npx tsx src/seeds/test-employees.seeds.ts
npx tsx src/seeds/demo-erp.seeds.ts
npm run dev            # http://localhost:3000
```

### 2. Frontend
```bash
cd erp-frontend-2
npm install
npm run dev            # http://localhost:4000
```
