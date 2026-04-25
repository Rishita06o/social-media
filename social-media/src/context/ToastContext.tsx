import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { CheckCircle2, Info, AlertCircle } from "lucide-react";
import type { ToastContextValue, ToastVariant } from "../types";

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

let toastId = 0;

function ToastAccent({ variant }: { variant?: ToastVariant }) {
  if (variant === "success") {
    return (
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400 shadow-[0_0_24px_-4px_rgba(52,211,153,0.45)]">
        <CheckCircle2 className="h-5 w-5" strokeWidth={2.25} />
      </div>
    );
  }
  if (variant === "error") {
    return (
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-500/15 text-rose-400 shadow-[0_0_24px_-4px_rgba(251,113,133,0.45)]">
        <AlertCircle className="h-5 w-5" strokeWidth={2.25} />
      </div>
    );
  }
  return (
    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-pixora-violet-deep/20 text-pixora-cyan shadow-[0_0_24px_-4px_rgba(34,211,238,0.35)]">
      <Info className="h-5 w-5" strokeWidth={2.25} />
    </div>
  );
}

type SimpleToast = {
  id: number;
  kind: "simple";
  message: string;
  variant: ToastVariant;
};

type ConfirmToast = {
  id: number;
  kind: "confirm";
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
};

type ToastEntry = SimpleToast | ConfirmToast;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastEntry[]>([]);

  const removeToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback(
    (message: string, variant: ToastVariant = "info") => {
      const id = ++toastId;
      setToasts((prev) => [...prev, { id, message, variant, kind: "simple" }]);
      window.setTimeout(() => removeToast(id), 3800);
    },
    [removeToast],
  );

  const confirmToast = useCallback(
    (
      message: string,
      onConfirm: () => void,
      options: { confirmLabel?: string; cancelLabel?: string } = {},
    ) => {
    const id = ++toastId;
    const { confirmLabel = "Delete", cancelLabel = "Cancel" } = options;
    setToasts((prev) => [
      ...prev,
      {
        id,
        message,
        kind: "confirm",
        confirmLabel,
        cancelLabel,
        onConfirm: () => {
          onConfirm();
          removeToast(id);
        },
        onCancel: () => removeToast(id),
      },
    ]);
  },
    [removeToast],
  );

  const value: ToastContextValue = { toast, confirmToast };

  const simpleToasts = useMemo(
    () => toasts.filter((t) => t.kind === "simple"),
    [toasts],
  );
  const confirmToasts = useMemo(
    () => toasts.filter((t) => t.kind === "confirm"),
    [toasts],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}

      {/* Simple toasts — top-right stack with entrance animation */}
      <div
        className="pointer-events-none fixed right-4 top-4 z-[10000] flex max-h-[calc(100dvh-2rem)] w-[min(100%,22rem)] flex-col gap-3 overflow-y-auto pr-0.5 pt-0.5 scrollbar-hide"
        aria-live="polite"
      >
        {simpleToasts.map((t) => (
          <div
            key={t.id}
            className="animate-pixora-toast-in pointer-events-auto relative overflow-hidden rounded-2xl border border-white/[0.08] bg-gradient-to-br from-pixora-surface/98 via-pixora-raised/95 to-pixora-deep/90 px-4 py-3.5 text-pixora-ice shadow-pixora pixora-toast-glow backdrop-blur-xl"
          >
            <div
              className="pointer-events-none absolute inset-0 opacity-[0.12]"
              style={{
                background:
                  "linear-gradient(105deg, transparent 40%, rgba(34,211,238,0.25) 50%, transparent 60%)",
                backgroundSize: "200% 100%",
                animation: "pixora-toast-shine 2.2s ease-in-out infinite",
              }}
            />
            <div className="relative flex gap-3">
              <ToastAccent variant={t.variant as ToastVariant} />
              <p
                className={`min-w-0 flex-1 pt-1.5 text-left text-sm font-medium leading-snug ${
                  t.variant === "success"
                    ? "text-emerald-100/95"
                    : t.variant === "error"
                      ? "text-rose-100/95"
                      : "text-pixora-ice"
                }`}
              >
                {t.message}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Confirm dialogs — centered with backdrop */}
      {confirmToasts.map((t) => (
        <div
          key={t.id}
          className="fixed inset-0 z-[10001] flex items-center justify-center bg-pixora-void/75 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-labelledby={`confirm-${t.id}`}
        >
          <button
            type="button"
            className="absolute inset-0 cursor-default"
            aria-label="Close dialog"
            onClick={t.onCancel}
          />
          <div
            className="animate-pixora-toast-in relative z-10 w-full max-w-md rounded-2xl border border-white/10 bg-gradient-to-b from-pixora-surface to-pixora-deep px-6 py-8 text-pixora-ice shadow-[0_0_0_1px_rgba(167,139,250,0.12),0_24px_64px_-16px_rgba(0,0,0,0.65),0_0_80px_-24px_rgba(109,40,217,0.35)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="pointer-events-none absolute -left-20 -top-20 h-40 w-40 rounded-full bg-pixora-violet-deep/25 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-16 -right-16 h-36 w-36 rounded-full bg-pixora-cyan/10 blur-3xl" />
            <p
              id={`confirm-${t.id}`}
              className="relative text-center text-lg font-semibold leading-snug text-pixora-ice"
            >
              {t.message}
            </p>
            <div className="relative mt-8 flex flex-wrap justify-center gap-3 sm:justify-end">
              <button
                type="button"
                className="min-w-[120px] rounded-xl border border-pixora-stroke bg-pixora-raised/90 px-6 py-3 text-sm font-semibold text-pixora-dim transition hover:border-pixora-violet/40 hover:bg-pixora-surface hover:text-pixora-ice"
                onClick={t.onCancel}
              >
                {t.cancelLabel}
              </button>
              <button
                type="button"
                className="min-w-[120px] rounded-xl bg-gradient-to-r from-rose-600 to-rose-500 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-rose-900/30 transition hover:brightness-110 active:scale-[0.98]"
                onClick={t.onConfirm}
              >
                {t.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      ))}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within ToastProvider");
  }
  return ctx;
}
