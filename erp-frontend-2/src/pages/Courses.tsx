import axios from "axios";
import {
  Banknote,
  BookOpen,
  CheckCircle2,
  Clock,
  Layers,
  Loader2,
  Pencil,
  Plus,
  Search,
  ToggleLeft,
  Trash2,
  Users,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ConfirmModal } from "../components/ui/ConfirmModal";
import { Modal } from "../components/ui/Modal";
import { Notice, type NoticeState } from "../components/ui/Notice";
import { Pagination } from "../components/ui/Pagination";
import { Select, type SelectOption } from "../components/ui/Select";
import {
  useCourses,
  useCreateCourse,
  useDeleteCourse,
  useUpdateCourse,
} from "../hooks/api/useCourses";
import { useDebounce } from "../hooks/useDebounce";
import { formatUZS, getApiErrorMessage } from "../lib/api";
import type { CourseLevel, ICourse } from "../types/course.type";

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-indigo-600 focus:outline-none focus:ring-4 focus:ring-indigo-600/10";

const LEVEL_OPTIONS: SelectOption[] = [
  { value: "BEGINNER", label: "Boshlang'ich", dotClass: "bg-emerald-500" },
  { value: "INTERMEDIATE", label: "O'rta", dotClass: "bg-amber-500" },
  { value: "ADVANCED", label: "Yuqori", dotClass: "bg-rose-500" },
];

const LEVEL_BADGE: Record<CourseLevel, { label: string; className: string }> = {
  BEGINNER: {
    label: "Boshlang'ich",
    className: "bg-emerald-50 text-emerald-700",
  },
  INTERMEDIATE: {
    label: "O'rta",
    className: "bg-amber-50 text-amber-700",
  },
  ADVANCED: {
    label: "Yuqori",
    className: "bg-rose-50 text-rose-700",
  },
};

const STATUS_FILTER_OPTIONS: SelectOption[] = [
  { value: "", label: "Barcha holatlar" },
  { value: "true", label: "Faol", dotClass: "bg-emerald-500" },
  { value: "false", label: "Nofaol", dotClass: "bg-slate-400" },
];

interface CourseFormState {
  name: string;
  description: string;
  durationMonths: string;
  lessonCount: string;
  price: string;
  level: CourseLevel;
  isActive: boolean;
}

const EMPTY_FORM: CourseFormState = {
  name: "",
  description: "",
  durationMonths: "6",
  lessonCount: "72",
  price: "",
  level: "BEGINNER",
  isActive: true,
};

const PAGE_LIMIT = 10;

const Courses = () => {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [levelFilter, setLevelFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const debouncedSearch = useDebounce(search, 300);

  const [notice, setNotice] = useState<NoticeState | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<ICourse | null>(null);
  const [form, setForm] = useState<CourseFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);

  const [deletingCourse, setDeletingCourse] = useState<ICourse | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const { data, isLoading, isError, error } = useCourses({
    page,
    limit: PAGE_LIMIT,
    search: debouncedSearch,
    level: levelFilter,
    isActive: statusFilter,
  });

  const createMutation = useCreateCourse();
  const updateMutation = useUpdateCourse();
  const deleteMutation = useDeleteCourse();

  const courses = data?.courses ?? [];
  const total = data?.total ?? 0;
  const totalPages = data?.totalPages ?? 1;
  const activeCount = courses.filter((c) => c.isActive).length;
  const totalGroups = courses.reduce((sum, c) => sum + (c.groups ?? 0), 0);
  const avgPrice =
    courses.length > 0
      ? courses.reduce((sum, c) => sum + Number(c.price || 0), 0) / courses.length
      : 0;

  const isUnauthorized = axios.isAxiosError(error) && error.response?.status === 401;
  const isSaving = createMutation.isPending || updateMutation.isPending;

  const openCreateModal = () => {
    setEditingCourse(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (course: ICourse) => {
    setEditingCourse(course);
    setForm({
      name: course.name,
      description: course.description ?? "",
      durationMonths: String(course.durationMonths),
      lessonCount: String(course.lessonCount),
      price: String(Number(course.price)),
      level: course.level,
      isActive: course.isActive,
    });
    setFormError(null);
    setModalOpen(true);
  };

  const closeFormModal = () => {
    if (isSaving) return;
    setModalOpen(false);
    setEditingCourse(null);
    setFormError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const name = form.name.trim();
    const durationMonths = Number(form.durationMonths);
    const lessonCount = form.lessonCount.trim() ? Number(form.lessonCount) : 0;
    const price = Number(form.price);

    if (!name) {
      setFormError("Kurs nomi kiritilishi shart");
      return;
    }
    if (!Number.isInteger(durationMonths) || durationMonths <= 0) {
      setFormError("Davomiyligi (oy) musbat butun son bo'lishi kerak");
      return;
    }
    if (!Number.isInteger(lessonCount) || lessonCount < 0) {
      setFormError("Darslar soni manfiy bo'lmagan butun son bo'lishi kerak");
      return;
    }
    if (form.price.trim() === "" || !Number.isFinite(price) || price < 0) {
      setFormError("Kurs narxi to'g'ri musbat son bo'lishi kerak");
      return;
    }

    const payload = {
      name,
      description: form.description.trim() || null,
      durationMonths,
      lessonCount,
      price,
      level: form.level,
      isActive: form.isActive,
    };

    try {
      if (editingCourse) {
        await updateMutation.mutateAsync({ id: editingCourse.id, payload });
        setNotice({ type: "success", message: `"${name}" kursi yangilandi` });
      } else {
        await createMutation.mutateAsync(payload);
        setNotice({ type: "success", message: `"${name}" kursi qo'shildi` });
      }
      setModalOpen(false);
      setEditingCourse(null);
    } catch (err) {
      setFormError(getApiErrorMessage(err, "Kursni saqlashda xatolik yuz berdi"));
    }
  };

  const handleToggleStatus = async (course: ICourse) => {
    try {
      await updateMutation.mutateAsync({
        id: course.id,
        payload: { isActive: !course.isActive },
      });
      setNotice({
        type: "success",
        message: `"${course.name}" holati ${!course.isActive ? "faol" : "nofaol"}ga o'zgartirildi`,
      });
    } catch (err) {
      setNotice({
        type: "error",
        message: getApiErrorMessage(err, "Holatni o'zgartirib bo'lmadi"),
      });
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingCourse) return;
    setDeleteError(null);
    try {
      await deleteMutation.mutateAsync(deletingCourse.id);
      setNotice({
        type: "success",
        message: `"${deletingCourse.name}" kursi o'chirildi`,
      });
      setDeletingCourse(null);
    } catch (err) {
      setDeleteError(getApiErrorMessage(err, "Kursni o'chirishda xatolik yuz berdi"));
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            Kurslar
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Yo&apos;nalishlar, o&apos;quv rejalari, darajalar va narxlar.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-600/20 transition hover:bg-indigo-500"
        >
          <Plus className="h-4 w-4" />
          Kurs qo&apos;shish
        </button>
      </div>

      <Notice notice={notice} onDismiss={() => setNotice(null)} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Jami kurslar</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <BookOpen className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">{total}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Faol (sahifada)</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">{activeCount}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">O&apos;rtacha narx</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <Banknote className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-lg font-bold text-slate-900">
            {courses.length > 0 ? formatUZS(avgPrice) : "—"}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Guruhlar (sahifada)</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
              <Users className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">{totalGroups}</p>
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Kurs nomi yoki tavsifi bo'yicha qidirish..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10"
          />
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:flex sm:items-center">
          <Select
            size="sm"
            icon={Layers}
            value={levelFilter}
            onChange={(val) => {
              setLevelFilter(val);
              setPage(1);
            }}
            options={[{ value: "", label: "Barcha darajalar" }, ...LEVEL_OPTIONS]}
            className="sm:w-48"
          />
          <Select
            size="sm"
            icon={ToggleLeft}
            value={statusFilter}
            onChange={(val) => {
              setStatusFilter(val);
              setPage(1);
            }}
            options={STATUS_FILTER_OPTIONS}
            className="sm:w-44"
          />
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {isLoading ? (
          <div className="flex items-center justify-center gap-2.5 py-16 text-sm text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
            Kurslar yuklanmoqda...
          </div>
        ) : isError ? (
          <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
            <p className="text-sm font-medium text-rose-600">
              {getApiErrorMessage(error, "Kurslarni yuklab bo'lmadi")}
            </p>
            {isUnauthorized && (
              <Link
                to="/login"
                className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
              >
                Tizimga kirish
              </Link>
            )}
          </div>
        ) : courses.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 px-6 py-16 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              <BookOpen className="h-6 w-6" />
            </div>
            <p className="text-sm font-semibold text-slate-800">Kurslar topilmadi</p>
            <p className="text-xs text-slate-500">
              Qidiruv shartini o&apos;zgartiring yoki yangi kurs qo&apos;shing.
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Kurs / Tavsif</th>
                    <th className="px-5 py-3.5">Daraja</th>
                    <th className="px-5 py-3.5">Davomiyligi</th>
                    <th className="px-5 py-3.5">Narxi</th>
                    <th className="px-5 py-3.5">Guruhlar</th>
                    <th className="px-5 py-3.5">Holat</th>
                    <th className="px-5 py-3.5 text-right">Amallar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {courses.map((course) => {
                    const levelInfo = LEVEL_BADGE[course.level] ?? LEVEL_BADGE.BEGINNER;
                    return (
                      <tr key={course.id} className="transition hover:bg-slate-50/70">
                        <td className="px-5 py-3.5">
                          <p className="font-semibold text-slate-900">{course.name}</p>
                          <p className="mt-0.5 truncate max-w-xs text-xs text-slate-500">
                            {course.description || "Tavsif kiritilmagan"}
                          </p>
                        </td>
                        <td className="px-5 py-3.5">
                          <span
                            className={`inline-flex rounded-md px-2.5 py-1 text-xs font-semibold ${levelInfo.className}`}
                          >
                            {levelInfo.label}
                          </span>
                        </td>
                        <td className="px-5 py-3.5">
                          <p className="inline-flex items-center gap-1.5 font-medium text-slate-800">
                            <Clock className="h-3.5 w-3.5 text-slate-400" />
                            {course.durationMonths} oy
                          </p>
                          <p className="text-xs text-slate-500">{course.lessonCount} ta dars</p>
                        </td>
                        <td className="px-5 py-3.5 font-semibold text-slate-900">
                          {formatUZS(course.price)}
                        </td>
                        <td className="px-5 py-3.5">
                          <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-2.5 py-1 text-xs font-semibold text-violet-700">
                            <Users className="h-3 w-3" />
                            {course.groups ?? 0} ta
                          </span>
                        </td>
                        <td className="px-5 py-3.5">
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(course)}
                            disabled={updateMutation.isPending}
                            title="Holatni almashtirish"
                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold transition ${
                              course.isActive
                                ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                course.isActive ? "bg-emerald-500" : "bg-slate-400"
                              }`}
                            />
                            {course.isActive ? "Faol" : "Nofaol"}
                          </button>
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditModal(course)}
                              title="Tahrirlash"
                              aria-label="Tahrirlash"
                              className="rounded-lg p-2 text-slate-400 transition hover:bg-indigo-50 hover:text-indigo-600"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setDeleteError(null);
                                setDeletingCourse(course);
                              }}
                              title="O'chirish"
                              aria-label="O'chirish"
                              className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <Pagination
              page={page}
              limit={PAGE_LIMIT}
              total={total}
              totalPages={totalPages}
              onPageChange={setPage}
            />
          </>
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={closeFormModal}
        title={editingCourse ? "Kursni tahrirlash" : "Yangi kurs qo'shish"}
        subtitle="Kurs nomi, davomiyligi, narxi va darajasini kiriting."
        disabled={isSaving}
      >
        <form onSubmit={handleSubmit} className="overflow-y-auto p-6 space-y-4">
          {formError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Kurs nomi <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                placeholder="Fullstack (Node.js + React)"
                maxLength={150}
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Daraja <span className="text-rose-500">*</span>
              </label>
              <Select
                value={form.level}
                onChange={(val) =>
                  setForm((prev) => ({ ...prev, level: val as CourseLevel }))
                }
                options={LEVEL_OPTIONS}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Oylik narxi (so&apos;m) <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                min="0"
                step="1000"
                value={form.price}
                onChange={(e) => setForm((prev) => ({ ...prev, price: e.target.value }))}
                placeholder="1500000"
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Davomiyligi (oy) <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                min="1"
                step="1"
                value={form.durationMonths}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, durationMonths: e.target.value }))
                }
                placeholder="9"
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Darslar soni
              </label>
              <input
                type="number"
                min="0"
                step="1"
                value={form.lessonCount}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, lessonCount: e.target.value }))
                }
                placeholder="108"
                className={inputClass}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Tavsif
              </label>
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, description: e.target.value }))
                }
                placeholder="Kurs dasturi va o'rganiladigan texnologiyalar haqida qisqacha ma'lumot..."
                className={inputClass}
              />
            </div>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2.5 select-none pt-1">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm((prev) => ({ ...prev, isActive: e.target.checked }))}
              className="h-4 w-4 rounded border-slate-300 accent-indigo-600"
            />
            <span className="text-sm font-medium text-slate-700">Kurs faol</span>
          </label>

          <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={closeFormModal}
              disabled={isSaving}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
            >
              Bekor qilish
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-70"
            >
              {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
              {editingCourse ? "Saqlash" : "Qo'shish"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deletingCourse)}
        onClose={() => {
          if (!deleteMutation.isPending) {
            setDeletingCourse(null);
            setDeleteError(null);
          }
        }}
        onConfirm={handleConfirmDelete}
        title="Kursni o'chirish"
        description={`"${deletingCourse?.name ?? ""}" kursini o'chirishni tasdiqlaysizmi?`}
        loading={deleteMutation.isPending}
        error={deleteError}
      />
    </div>
  );
};

export default Courses;
