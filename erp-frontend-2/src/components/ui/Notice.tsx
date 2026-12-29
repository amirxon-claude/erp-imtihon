import { AlertCircle, CheckCircle2, X } from "lucide-react";

export interface NoticeState {
  type: "success" | "error";
  message: string;
}

interface NoticeProps {
  notice: NoticeState | null;
  onDismiss: () => void;
}

export const Notice = ({ notice, onDismiss }: NoticeProps) => {
  if (!notice) return null;

  const isSuccess = notice.type === "success";
  return (
    <div
      role="status"
      className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-medium ${
        isSuccess
          ? "border-emerald-200 bg-emerald-50 text-emerald-800"
          : "border-rose-200 bg-rose-50 text-rose-700"
      }`}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        {isSuccess ? (
          <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-emerald-600" />
        ) : (
          <AlertCircle className="h-4.5 w-4.5 shrink-0 text-rose-600" />
        )}
        <span className="truncate sm:whitespace-normal">{notice.message}</span>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Yopish"
        className="rounded-lg p-1 opacity-70 transition hover:opacity-100"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
};

export default Notice;
