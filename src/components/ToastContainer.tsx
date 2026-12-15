"use client";

import { useSimulation } from "@/context/SimulationContext";
import { SEPOLIA_EXPLORER_URL } from "@/lib/constants";
import { ToastType } from "@/types/simulation";

const TOAST_STYLES: Record<
  ToastType,
  { border: string; icon: string; iconColor: string }
> = {
  success: {
    border: "border-[#A7F3D0]",
    icon: "fa-solid fa-circle-check",
    iconColor: "text-[#059669]",
  },
  error: {
    border: "border-[#FECACA]",
    icon: "fa-solid fa-circle-xmark",
    iconColor: "text-[#DC2626]",
  },
  warning: {
    border: "border-[#FDE68A]",
    icon: "fa-solid fa-triangle-exclamation",
    iconColor: "text-[#D97706]",
  },
  info: {
    border: "border-[#BFDBFE]",
    icon: "fa-solid fa-circle-info",
    iconColor: "text-[#2563EB]",
  },
};

export function ToastContainer() {
  const { toasts, removeToast } = useSimulation();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-5 left-5 z-50 flex flex-col gap-2.5 w-[calc(100vw-2.5rem)] max-w-sm pointer-events-none"
    >
      {toasts.map((toast) => {
        const style = TOAST_STYLES[toast.type];
        return (
          <div
            key={toast.id}
            className={`pointer-events-auto rounded-xl border ${style.border} bg-[#FFFFFF] p-4 shadow-[0_10px_25px_rgba(15,23,42,0.08)] transition-all duration-300`}
          >
            <div className="flex items-start gap-3">
              <i
                className={`${style.icon} ${style.iconColor} text-base mt-0.5 shrink-0`}
              />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-[#0F172A]">{toast.title}</p>
                <p className="text-xs text-[#475569] mt-1 leading-relaxed">
                  {toast.message}
                </p>
                {toast.txHash && (
                  <a
                    href={`${SEPOLIA_EXPLORER_URL}/tx/${toast.txHash}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 mt-2 text-[11px] font-semibold text-[#2563EB] hover:underline"
                  >
                    <i className="fa-solid fa-arrow-up-right-from-square text-[10px]" />
                    عرض المعاملة على Sepolia Etherscan
                  </a>
                )}
              </div>
              <button
                type="button"
                onClick={() => removeToast(toast.id)}
                className="text-[#94A3B8] hover:text-[#0F172A] transition-colors p-0.5 cursor-pointer"
                aria-label="إغلاق الإشعار"
              >
                <i className="fa-solid fa-xmark text-xs" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
