import axios from "axios";
import {
  Activity,
  BookOpen,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock,
  DoorOpen,
  Loader2,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
  UserRound,
  Users,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ConfirmModal } from "../components/ui/ConfirmModal";
import { Modal } from "../components/ui/Modal";
import { Notice, type NoticeState } from "../components/ui/Notice";
import { Pagination } from "../components/ui/Pagination";
import { Select, type SelectOption } from "../components/ui/Select";
import { useBranches } from "../hooks/api/useBranches";
import { useCourses } from "../hooks/api/useCourses";
import {
  useCreateGroup,
  useDeleteGroup,
  useGroups,
  useTeachers,
  useUpdateGroup,
} from "../hooks/api/useGroups";
import { useDebounce } from "../hooks/useDebounce";
import { formatDate, getApiErrorMessage } from "../lib/api";
import type { GroupDays, GroupStatus, IGroup } from "../types/group.type";

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-indigo-600 focus:outline-none focus:ring-4 focus:ring-indigo-600/10";

const DAYS_OPTIONS: SelectOption[] = [
  { value: "ODD", label: "Toq kunlar", description: "Du / Chor / Juma" },
  { value: "EVEN", label: "Juft kunlar", description: "Se / Pay / Shanba" },
  { value: "DAILY", label: "Har kuni", description: "Dushanba – Juma" },
  { value: "WEEKEND", label: "Dam olish", description: "Shanba / Yakshanba" },
];

const DAYS_LABEL: Record<GroupDays, string> = {
  ODD: "Du / Chor / Jum",
  EVEN: "Se / Pay / Shan",
  DAILY: "Har kuni",
  WEEKEND: "Shan / Yak",
};

const STATUS_OPTIONS: SelectOption[] = [
  { value: "NEW", label: "Yangi", dotClass: "bg-sky-500" },
  { value: "ACTIVE", label: "Faol", dotClass: "bg-emerald-500" },
  { value: "PAUSED", label: "To'xtatilgan", dotClass: "bg-amber-500" },
  { value: "COMPLETED", label: "Yakunlangan", dotClass: "bg-indigo-500" },
  { value: "CANCELLED", label: "Bekor qilingan", dotClass: "bg-rose-500" },
];

const STATUS_BADGE: Record<GroupStatus, { label: string; className: string }> = {
  NEW: { label: "Yangi", className: "bg-sky-50 text-sky-700" },
  ACTIVE: { label: "Faol", className: "bg-emerald-50 text-emerald-700" },
  PAUSED: { label: "To'xtatilgan", className: "bg-amber-50 text-amber-700" },
  COMPLETED: { label: "Yakunlangan", className: "bg-indigo-50 text-indigo-700" },
  CANCELLED: { label: "Bekor qilingan", className: "bg-rose-50 text-rose-700" },
};

interface GroupFormState {
  name: string;
  courseId: string;
  branchId: string;
  teacherId: string;
  room: string;
  days: GroupDays;
  startTime: string;
  endTime: string;
  startDate: string;
  endDate: string;
  maxStudents: string;
  status: GroupStatus;
}

const getDefaultStartDate = () => new Date().toISOString().slice(0, 10);

const createEmptyForm = (): GroupFormState => ({
  name: "",
  courseId: "",
  branchId: "",
  teacherId: "",
  room: "",
  days: "ODD",
  startTime: "09:00",
  endTime: "11:00",
  startDate: getDefaultStartDate(),
  endDate: "",
  maxStudents: "20",
  status: "NEW",
});

const PAGE_LIMIT = 10;

const Groups = () => {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [branchFilter, setBranchFilter] = useState("");
  const [courseFilter, setCourseFilter] = useState("");
  const [daysFilter, setDaysFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const debouncedSearch = useDebounce(search, 300);

  const [notice, setNotice] = useState<NoticeState | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<IGroup | null>(null);
  const [form, setForm] = useState<GroupFormState>(createEmptyForm);
  const [formError, setFormError] = useState<string | null>(null);

  const [deletingGroup, setDeletingGroup] = useState<IGroup | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const { data, isLoading, isError, error } = useGroups({
    page,
    limit: PAGE_LIMIT,
    search: debouncedSearch,
    branchId: branchFilter,
    courseId: courseFilter,
    days: daysFilter,
    status: statusFilter,
  });

  const { data: branchesData } = useBranches({ page: 1, limit: 100 });
  const { data: coursesData } = useCourses({ page: 1, limit: 100 });
  const { data: teachers = [] } = useTeachers();

  const createMutation = useCreateGroup();
  const updateMutation = useUpdateGroup();
  const deleteMutation = useDeleteGroup();

  const groups = data?.groups ?? [];
  const total = data?.total ?? 0;
  const totalPages = data?.totalPages ?? 1;
  const activeCount = groups.filter((g) => g.status === "ACTIVE").length;
  const newCount = groups.filter((g) => g.status === "NEW").length;
  const completedCount = groups.filter(
    (g) => g.status === "COMPLETED" || g.status === "PAUSED",
  ).length;

  const branchOptions: SelectOption[] = (branchesData?.branches ?? []).map((b) => ({
    value: String(b.id),
    label: b.name,
    description: b.address,
  }));

  const courseOptions: SelectOption[] = (coursesData?.courses ?? []).map((c) => ({
    value: String(c.id),
    label: c.name,
    description: `${c.durationMonths} oy`,
  }));

  const teacherOptions: SelectOption[] = [
    { value: "", label: "O'qituvchi tayinlanmagan" },
    ...teachers.map((t) => ({
      value: String(t.id),
      label: t.fullName,
      description: t.position,
    })),
  ];

  const isUnauthorized = axios.isAxiosError(error) && error.response?.status === 401;
  const isSaving = createMutation.isPending || updateMutation.isPending;

  const openCreateModal = () => {
    setEditingGroup(null);
    const next = createEmptyForm();
    if (branchesData?.branches?.[0]) {
      next.branchId = String(branchesData.branches[0].id);
    }
    if (coursesData?.courses?.[0]) {
      next.courseId = String(coursesData.courses[0].id);
    }
    setForm(next);
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (group: IGroup) => {
    setEditingGroup(group);
    setForm({
      name: group.name,
      courseId: String(group.courseId),
      branchId: String(group.branchId),
      teacherId: group.teacherId ? String(group.teacherId) : "",
      room: group.room ?? "",
      days: group.days,
      startTime: group.startTime,
      endTime: group.endTime,
      startDate: formatDate(group.startDate),
      endDate: group.endDate ? formatDate(group.endDate) : "",
      maxStudents: String(group.maxStudents),
      status: group.status,
    });
    setFormError(null);
    setModalOpen(true);
  };

  const closeFormModal = () => {
    if (isSaving) return;
    setModalOpen(false);
    setEditingGroup(null);
    setFormError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const name = form.name.trim();
    const courseId = Number(form.courseId);
    const branchId = Number(form.branchId);
    const teacherId = form.teacherId ? Number(form.teacherId) : null;
    const maxStudents = Number(form.maxStudents);

    if (!name) {
      setFormError("Guruh nomi kiritilishi shart");
      return;
    }
    if (!Number.isInteger(courseId) || courseId <= 0) {
      setFormError("Kursni tanlang");
      return;
    }
    if (!Number.isInteger(branchId) || branchId <= 0) {
      setFormError("Filialni tanlang");
      return;
    }
    if (!form.startTime || !form.endTime) {
      setFormError("Dars boshlanish va tugash vaqtini kiriting");
      return;
    }
    if (form.startTime >= form.endTime) {
      setFormError("Tugash vaqti boshlanish vaqtidan kechroq bo'lishi kerak");
      return;
    }
    if (!form.startDate) {
      setFormError("Boshlanish sanasini kiriting");
      return;
    }
    if (form.endDate && form.endDate < form.startDate) {
      setFormError("Tugash sanasi boshlanish sanasidan oldin bo'lmasligi kerak");
      return;
    }
    if (!Number.isInteger(maxStudents) || maxStudents <= 0) {
      setFormError("Maksimal talabalar soni musbat butun son bo'lishi kerak");
      return;
    }

    const payload = {
      name,
      courseId,
      branchId,
      teacherId,
      room: form.room.trim() || null,
      days: form.days,
      startTime: form.startTime,
      endTime: form.endTime,
      startDate: form.startDate,
      endDate: form.endDate || null,
      maxStudents,
      status: form.status,
    };

    try {
      if (editingGroup) {
        await updateMutation.mutateAsync({ id: editingGroup.id, payload });
        setNotice({ type: "success", message: `"${name}" guruhi yangilandi` });
      } else {
        await createMutation.mutateAsync(payload);
        setNotice({ type: "success", message: `"${name}" guruhi qo'shildi` });
      }
      setModalOpen(false);
      setEditingGroup(null);
    } catch (err) {
      setFormError(getApiErrorMessage(err, "Guruhni saqlashda xatolik yuz berdi"));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingGroup) return;
    setDeleteError(null);
    try {
      await deleteMutation.mutateAsync(deletingGroup.id);
      setNotice({
        type: "success",
        message: `"${deletingGroup.name}" guruhi o'chirildi`,
      });
      setDeletingGroup(null);
    } catch (err) {
      setDeleteError(getApiErrorMessage(err, "Guruhni o'chirishda xatolik yuz berdi"));
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            Guruhlar
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Faol va yangi ochilayotgan o&apos;quv guruhlari, dars jadvali va o&apos;qituvchilar.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-600/20 transition hover:bg-indigo-500"
        >
          <Plus className="h-4 w-4" />
          Guruh qo&apos;shish
        </button>
      </div>

      <Notice notice={notice} onDismiss={() => setNotice(null)} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Jami guruhlar</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Users className="h-4 w-4" />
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
            <span className="text-xs font-medium text-slate-500">Yangi (sahifada)</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
              <Sparkles className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">{newCount}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Yakunlangan / Pauzada
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <Activity className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">{completedCount}</p>
        </div>
      </div>

      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Guruh nomi yoki xona bo'yicha qidirish..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10"
          />
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          <Select
            size="sm"
            icon={Building2}
            value={branchFilter}
            onChange={(val) => {
              setBranchFilter(val);
              setPage(1);
            }}
            options={[{ value: "", label: "Barcha filiallar" }, ...branchOptions]}
          />
          <Select
            size="sm"
            icon={BookOpen}
            value={courseFilter}
            onChange={(val) => {
              setCourseFilter(val);
              setPage(1);
            }}
            options={[{ value: "", label: "Barcha kurslar" }, ...courseOptions]}
          />
          <Select
            size="sm"
            icon={CalendarDays}
            value={daysFilter}
            onChange={(val) => {
              setDaysFilter(val);
              setPage(1);
            }}
            options={[{ value: "", label: "Barcha kunlar" }, ...DAYS_OPTIONS]}
          />
          <Select
            size="sm"
            icon={Activity}
            value={statusFilter}
            onChange={(val) => {
              setStatusFilter(val);
              setPage(1);
            }}
            options={[{ value: "", label: "Barcha holatlar" }, ...STATUS_OPTIONS]}
          />
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {isLoading ? (
          <div className="flex items-center justify-center gap-2.5 py-16 text-sm text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
            Guruhlar yuklanmoqda...
          </div>
        ) : isError ? (
          <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
            <p className="text-sm font-medium text-rose-600">
              {getApiErrorMessage(error, "Guruhlarni yuklab bo'lmadi")}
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
        ) : groups.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 px-6 py-16 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              <Users className="h-6 w-6" />
            </div>
            <p className="text-sm font-semibold text-slate-800">Guruhlar topilmadi</p>
            <p className="text-xs text-slate-500">
              Filtrlarni tozalang yoki yangi o&apos;quv guruhini yarating.
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Guruh / Xona</th>
                    <th className="px-5 py-3.5">Kurs / Filial</th>
                    <th className="px-5 py-3.5">O&apos;qituvchi</th>
                    <th className="px-5 py-3.5">Jadval</th>
                    <th className="px-5 py-3.5">Muddat / Sig&apos;im</th>
                    <th className="px-5 py-3.5">Holat</th>
                    <th className="px-5 py-3.5 text-right">Amallar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {groups.map((group) => {
                    const statusInfo = STATUS_BADGE[group.status] ?? STATUS_BADGE.NEW;
                    return (
                      <tr key={group.id} className="transition hover:bg-slate-50/70">
                        <td className="px-5 py-3.5">
                          <p className="font-semibold text-slate-900">{group.name}</p>
                          <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-slate-500">
                            <DoorOpen className="h-3.5 w-3.5 text-slate-400" />
                            {group.room || "Xona belgilanmagan"}
                          </p>
                        </td>
                        <td className="px-5 py-3.5">
                          <p className="font-medium text-slate-800">
                            {group.course?.name ?? "—"}
                          </p>
                          <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-slate-500">
                            <Building2 className="h-3 w-3 text-slate-400" />
                            {group.branch?.name ?? "—"}
                          </p>
                        </td>
                        <td className="px-5 py-3.5">
                          {group.teacher ? (
                            <div className="inline-flex items-center gap-2">
                              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-indigo-50 text-xs font-bold text-indigo-600">
                                {group.teacher.fullName.charAt(0).toUpperCase()}
                              </span>
                              <div>
                                <p className="text-xs font-semibold text-slate-800">
                                  {group.teacher.fullName}
                                </p>
                                <p className="text-[11px] text-slate-500">
                                  @{group.teacher.username}
                                </p>
                              </div>
                            </div>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                              <UserRound className="h-3.5 w-3.5" />
                              Tayinlanmagan
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-3.5">
                          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                            <Clock className="h-3.5 w-3.5 text-slate-400" />
                            {group.startTime} – {group.endTime}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {DAYS_LABEL[group.days] ?? group.days}
                          </p>
                        </td>
                        <td className="px-5 py-3.5">
                          <p className="font-mono text-xs text-slate-700">
                            {formatDate(group.startDate)}
                            {group.endDate ? ` → ${formatDate(group.endDate)}` : ""}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            Sig&apos;im: {group.maxStudents} o&apos;rin
                          </p>
                        </td>
                        <td className="px-5 py-3.5">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${statusInfo.className}`}
                          >
                            {statusInfo.label}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditModal(group)}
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
                                setDeletingGroup(group);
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
        title={editingGroup ? "Guruhni tahrirlash" : "Yangi guruh qo'shish"}
        subtitle="Guruhni kurs, filial, o'qituvchi va jadval bilan bog'lang."
        disabled={isSaving}
      >
        <form onSubmit={handleSubmit} className="overflow-y-auto p-6 space-y-4">
          {formError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
              {formError}
            </div>
          )}

          {branchOptions.length === 0 || courseOptions.length === 0 ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
              Guruh yaratish uchun avval kamida bitta{" "}
              <Link to="/branches" className="font-semibold underline">
                filial
              </Link>{" "}
              va{" "}
              <Link to="/courses" className="font-semibold underline">
                kurs
              </Link>{" "}
              qo&apos;shilgan bo&apos;lishi kerak.
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Guruh nomi <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                placeholder="Fullstack FN-14"
                maxLength={150}
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Kurs <span className="text-rose-500">*</span>
              </label>
              <Select
                value={form.courseId}
                onChange={(val) => setForm((prev) => ({ ...prev, courseId: val }))}
                options={courseOptions}
                placeholder="Kursni tanlang"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Filial <span className="text-rose-500">*</span>
              </label>
              <Select
                value={form.branchId}
                onChange={(val) => setForm((prev) => ({ ...prev, branchId: val }))}
                options={branchOptions}
                placeholder="Filialni tanlang"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                O&apos;qituvchi
              </label>
              <Select
                value={form.teacherId}
                onChange={(val) => setForm((prev) => ({ ...prev, teacherId: val }))}
                options={teacherOptions}
                placeholder="O'qituvchini tanlang"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Xona
              </label>
              <input
                type="text"
                value={form.room}
                onChange={(e) => setForm((prev) => ({ ...prev, room: e.target.value }))}
                placeholder="A-204"
                maxLength={50}
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Dars kunlari <span className="text-rose-500">*</span>
              </label>
              <Select
                value={form.days}
                onChange={(val) =>
                  setForm((prev) => ({ ...prev, days: val as GroupDays }))
                }
                options={DAYS_OPTIONS}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Holat <span className="text-rose-500">*</span>
              </label>
              <Select
                value={form.status}
                onChange={(val) =>
                  setForm((prev) => ({ ...prev, status: val as GroupStatus }))
                }
                options={STATUS_OPTIONS}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Boshlanish vaqti <span className="text-rose-500">*</span>
              </label>
              <input
                type="time"
                value={form.startTime}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, startTime: e.target.value }))
                }
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Tugash vaqti <span className="text-rose-500">*</span>
              </label>
              <input
                type="time"
                value={form.endTime}
                onChange={(e) => setForm((prev) => ({ ...prev, endTime: e.target.value }))}
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Boshlanish sanasi <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                value={form.startDate}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, startDate: e.target.value }))
                }
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Tugash sanasi (ixtiyoriy)
              </label>
              <input
                type="date"
                value={form.endDate}
                onChange={(e) => setForm((prev) => ({ ...prev, endDate: e.target.value }))}
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Maksimal talabalar soni <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                min="1"
                step="1"
                value={form.maxStudents}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, maxStudents: e.target.value }))
                }
                placeholder="20"
                className={inputClass}
              />
            </div>
          </div>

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
              {editingGroup ? "Saqlash" : "Qo'shish"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deletingGroup)}
        onClose={() => {
          if (!deleteMutation.isPending) {
            setDeletingGroup(null);
            setDeleteError(null);
          }
        }}
        onConfirm={handleConfirmDelete}
        title="Guruhni o'chirish"
        description={`"${deletingGroup?.name ?? ""}" guruhini o'chirishni tasdiqlaysizmi?`}
        loading={deleteMutation.isPending}
        error={deleteError}
      />
    </div>
  );
};

export default Groups;
