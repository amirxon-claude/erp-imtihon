import {
  Building2,
  CheckCircle2,
  ExternalLink,
  Loader2,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Search,
  ToggleLeft,
  Trash2,
  Users,
  XCircle,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { ConfirmModal } from "../components/ui/ConfirmModal";
import { Modal } from "../components/ui/Modal";
import { Notice, type NoticeState } from "../components/ui/Notice";
import { Pagination } from "../components/ui/Pagination";
import { Select, type SelectOption } from "../components/ui/Select";
import {
  useBranches,
  useCreateBranch,
  useDeleteBranch,
  useUpdateBranch,
} from "../hooks/api/useBranches";
import { useDebounce } from "../hooks/useDebounce";
import { getApiErrorMessage } from "../lib/api";
import type { IBranch } from "../types/branch.type";

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-indigo-600 focus:outline-none focus:ring-4 focus:ring-indigo-600/10";

const STATUS_FILTER_OPTIONS: SelectOption[] = [
  { value: "", label: "Barcha holatlar" },
  { value: "true", label: "Faol", dotClass: "bg-emerald-500" },
  { value: "false", label: "Nofaol", dotClass: "bg-slate-400" },
];

interface BranchFormState {
  name: string;
  address: string;
  phone: string;
  latitude: string;
  longitude: string;
  isActive: boolean;
}

const EMPTY_FORM: BranchFormState = {
  name: "",
  address: "",
  phone: "",
  latitude: "",
  longitude: "",
  isActive: true,
};

const PAGE_LIMIT = 10;

const Branches = () => {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const debouncedSearch = useDebounce(search, 300);

  const [notice, setNotice] = useState<NoticeState | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBranch, setEditingBranch] = useState<IBranch | null>(null);
  const [form, setForm] = useState<BranchFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);

  const [deletingBranch, setDeletingBranch] = useState<IBranch | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const { data, isLoading, isError, error } = useBranches({
    page,
    limit: PAGE_LIMIT,
    search: debouncedSearch,
    isActive: statusFilter,
  });

  const createMutation = useCreateBranch();
  const updateMutation = useUpdateBranch();
  const deleteMutation = useDeleteBranch();

  const branches = data?.branches ?? [];
  const total = data?.total ?? 0;
  const totalPages = data?.totalPages ?? 1;
  const activeCount = branches.filter((b) => b.isActive).length;
  const inactiveCount = branches.filter((b) => !b.isActive).length;
  const totalGroups = branches.reduce((sum, b) => sum + (b.groups ?? 0), 0);

  const isUnauthorized = axios.isAxiosError(error) && error.response?.status === 401;
  const isSaving = createMutation.isPending || updateMutation.isPending;

  const openCreateModal = () => {
    setEditingBranch(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (branch: IBranch) => {
    setEditingBranch(branch);
    setForm({
      name: branch.name,
      address: branch.address,
      phone: branch.phone ?? "",
      latitude: branch.latitude ?? "",
      longitude: branch.longitude ?? "",
      isActive: branch.isActive,
    });
    setFormError(null);
    setModalOpen(true);
  };

  const closeFormModal = () => {
    if (isSaving) return;
    setModalOpen(false);
    setEditingBranch(null);
    setFormError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const name = form.name.trim();
    const address = form.address.trim();
    if (!name) {
      setFormError("Filial nomi kiritilishi shart");
      return;
    }
    if (!address) {
      setFormError("Filial manzili kiritilishi shart");
      return;
    }

    const latTrimmed = form.latitude.trim();
    const lngTrimmed = form.longitude.trim();
    const latitude = latTrimmed ? Number(latTrimmed) : null;
    const longitude = lngTrimmed ? Number(lngTrimmed) : null;

    if (latitude !== null && (!Number.isFinite(latitude) || latitude < -90 || latitude > 90)) {
      setFormError("Latitude -90 va 90 oralig'ida bo'lishi kerak");
      return;
    }
    if (
      longitude !== null &&
      (!Number.isFinite(longitude) || longitude < -180 || longitude > 180)
    ) {
      setFormError("Longitude -180 va 180 oralig'ida bo'lishi kerak");
      return;
    }

    const payload = {
      name,
      address,
      phone: form.phone.trim() || null,
      latitude,
      longitude,
      isActive: form.isActive,
    };

    try {
      if (editingBranch) {
        await updateMutation.mutateAsync({ id: editingBranch.id, payload });
        setNotice({ type: "success", message: `"${name}" filiali yangilandi` });
      } else {
        await createMutation.mutateAsync(payload);
        setNotice({ type: "success", message: `"${name}" filiali qo'shildi` });
      }
      setModalOpen(false);
      setEditingBranch(null);
    } catch (err) {
      setFormError(getApiErrorMessage(err, "Filialni saqlashda xatolik yuz berdi"));
    }
  };

  const handleToggleStatus = async (branch: IBranch) => {
    try {
      await updateMutation.mutateAsync({
        id: branch.id,
        payload: { isActive: !branch.isActive },
      });
      setNotice({
        type: "success",
        message: `"${branch.name}" holati ${!branch.isActive ? "faol" : "nofaol"}ga o'zgartirildi`,
      });
    } catch (err) {
      setNotice({
        type: "error",
        message: getApiErrorMessage(err, "Holatni o'zgartirib bo'lmadi"),
      });
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingBranch) return;
    setDeleteError(null);
    try {
      await deleteMutation.mutateAsync(deletingBranch.id);
      setNotice({
        type: "success",
        message: `"${deletingBranch.name}" filiali o'chirildi`,
      });
      setDeletingBranch(null);
    } catch (err) {
      setDeleteError(getApiErrorMessage(err, "Filialni o'chirishda xatolik yuz berdi"));
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            Filiallar
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Markaz filiallari, manzillar va ularning holati boshqaruvi.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-600/20 transition hover:bg-indigo-500"
        >
          <Plus className="h-4 w-4" />
          Filial qo&apos;shish
        </button>
      </div>

      <Notice notice={notice} onDismiss={() => setNotice(null)} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Jami filiallar</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Building2 className="h-4 w-4" />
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
            <span className="text-xs font-medium text-slate-500">Nofaol (sahifada)</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
              <XCircle className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">{inactiveCount}</p>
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
            placeholder="Filial nomi yoki manzili bo'yicha qidirish..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10"
          />
        </div>

        <Select
          size="sm"
          icon={ToggleLeft}
          value={statusFilter}
          onChange={(val) => {
            setStatusFilter(val);
            setPage(1);
          }}
          options={STATUS_FILTER_OPTIONS}
          className="sm:w-48"
        />
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {isLoading ? (
          <div className="flex items-center justify-center gap-2.5 py-16 text-sm text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
            Filiallar yuklanmoqda...
          </div>
        ) : isError ? (
          <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
            <p className="text-sm font-medium text-rose-600">
              {getApiErrorMessage(error, "Filiallarni yuklab bo'lmadi")}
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
        ) : branches.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 px-6 py-16 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              <Building2 className="h-6 w-6" />
            </div>
            <p className="text-sm font-semibold text-slate-800">Filiallar topilmadi</p>
            <p className="text-xs text-slate-500">
              Qidiruv shartini o&apos;zgartiring yoki yangi filial qo&apos;shing.
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Filial / Manzil</th>
                    <th className="px-5 py-3.5">Telefon</th>
                    <th className="px-5 py-3.5">Koordinatalar</th>
                    <th className="px-5 py-3.5">Guruhlar</th>
                    <th className="px-5 py-3.5">Holat</th>
                    <th className="px-5 py-3.5 text-right">Amallar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {branches.map((branch) => {
                    const hasCoords = Boolean(branch.latitude && branch.longitude);
                    return (
                      <tr key={branch.id} className="transition hover:bg-slate-50/70">
                        <td className="px-5 py-3.5">
                          <p className="font-semibold text-slate-900">{branch.name}</p>
                          <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                            <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                            <span className="truncate max-w-xs">{branch.address}</span>
                          </p>
                        </td>
                        <td className="px-5 py-3.5 font-mono text-xs text-slate-600">
                          {branch.phone ? (
                            <span className="inline-flex items-center gap-1.5">
                              <Phone className="h-3.5 w-3.5 text-slate-400" />
                              {branch.phone}
                            </span>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="px-5 py-3.5 font-mono text-xs text-slate-600">
                          {hasCoords ? (
                            <a
                              href={`https://maps.google.com/?q=${branch.latitude},${branch.longitude}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-indigo-600 hover:underline"
                            >
                              {Number(branch.latitude).toFixed(4)},{" "}
                              {Number(branch.longitude).toFixed(4)}
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="px-5 py-3.5">
                          <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-2.5 py-1 text-xs font-semibold text-violet-700">
                            <Users className="h-3 w-3" />
                            {branch.groups ?? 0} ta
                          </span>
                        </td>
                        <td className="px-5 py-3.5">
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(branch)}
                            disabled={updateMutation.isPending}
                            title="Holatni almashtirish"
                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold transition ${
                              branch.isActive
                                ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                branch.isActive ? "bg-emerald-500" : "bg-slate-400"
                              }`}
                            />
                            {branch.isActive ? "Faol" : "Nofaol"}
                          </button>
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditModal(branch)}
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
                                setDeletingBranch(branch);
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
        title={editingBranch ? "Filialni tahrirlash" : "Yangi filial qo'shish"}
        subtitle="Filial ma'lumotlarini to'ldiring va saqlang."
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
                Filial nomi <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                placeholder="Chilonzor filiali"
                maxLength={150}
                className={inputClass}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Manzil <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={form.address}
                onChange={(e) => setForm((prev) => ({ ...prev, address: e.target.value }))}
                placeholder="Toshkent sh., Qatortol ko'chasi, 28"
                className={inputClass}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Telefon raqami
              </label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm((prev) => ({ ...prev, phone: e.target.value }))}
                placeholder="+998712000101"
                maxLength={20}
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Latitude (ixtiyoriy)
              </label>
              <input
                type="number"
                step="0.000001"
                value={form.latitude}
                onChange={(e) => setForm((prev) => ({ ...prev, latitude: e.target.value }))}
                placeholder="41.285610"
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Longitude (ixtiyoriy)
              </label>
              <input
                type="number"
                step="0.000001"
                value={form.longitude}
                onChange={(e) => setForm((prev) => ({ ...prev, longitude: e.target.value }))}
                placeholder="69.203920"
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
            <span className="text-sm font-medium text-slate-700">Filial faol</span>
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
              {editingBranch ? "Saqlash" : "Qo'shish"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deletingBranch)}
        onClose={() => {
          if (!deleteMutation.isPending) {
            setDeletingBranch(null);
            setDeleteError(null);
          }
        }}
        onConfirm={handleConfirmDelete}
        title="Filialni o'chirish"
        description={`"${deletingBranch?.name ?? ""}" filialini o'chirishni tasdiqlaysizmi?`}
        loading={deleteMutation.isPending}
        error={deleteError}
      />
    </div>
  );
};

export default Branches;
