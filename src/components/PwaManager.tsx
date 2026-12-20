"use client";

import { useEffect, useState } from "react";
import { NovaPayLogo } from "@/components/BrandAssets";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function PwaManager() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Ignore SW registration errors in unsupported contexts
      });
    }

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
    };
  }, []);

  if (!deferredPrompt || dismissed) return null;

  const handleInstall = async () => {
    await deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
  };

  return (
    <div className="fixed bottom-4 right-4 z-40 max-w-xs bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl shadow-[0_10px_25px_rgba(15,23,42,0.1)] p-3.5 flex items-center gap-3">
      <NovaPayLogo size={34} className="shrink-0" />
      <div className="flex-1 min-w-0">
        <p className="text-xs font-bold text-[#0F172A]">تثبيت تطبيق نوفا باي</p>
        <p className="text-[11px] text-[#64748B] truncate">
          وصول سريع من الشاشة الرئيسية
        </p>
      </div>
      <button
        type="button"
        onClick={handleInstall}
        className="px-3 py-1.5 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white text-[11px] font-semibold cursor-pointer shrink-0"
      >
        تثبيت
      </button>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        className="text-[#94A3B8] hover:text-[#0F172A] p-1 cursor-pointer"
        aria-label="إغلاق"
      >
        <i className="fa-solid fa-xmark text-xs" />
      </button>
    </div>
  );
}
