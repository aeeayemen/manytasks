"use client";

import { useSimulation } from "@/context/SimulationContext";
import { AuthScreen } from "@/components/AuthScreen";

export function PlatformShell({ children }: { children: React.ReactNode }) {
  const { platformClosed, dbConnected, isAuthLoading, authUser } =
    useSimulation();

  if (platformClosed) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex items-center justify-center p-4">
        <div className="max-w-lg w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-8 text-center shadow-[0_4px_12px_rgba(15,23,42,0.05)] space-y-4">
          <div className="w-12 h-12 rounded-lg bg-[#FEF2F2] border border-[#FECACA] flex items-center justify-center mx-auto text-[#DC2626]">
            <i className="fa-solid fa-server text-lg" />
          </div>
          <span className="inline-block px-2.5 py-1 rounded-md bg-[#FEF2F2] text-[#DC2626] text-[11px] font-mono font-semibold">
            HTTP 503 • SERVICE UNAVAILABLE
          </span>
          <h1 className="text-xl font-bold text-[#0F172A]">
            المنصة متوقفة حالياً لأعمال التحديث المالي
          </h1>
          <p className="text-xs sm:text-sm text-[#64748B] leading-relaxed">
            عذراً، خوادم منصة نوفا باي وبوابات السحب تخضع لصيانة طارئة وترحيل
            للبيانات. سيتم استئناف الخدمة فور الانتهاء من التدقيق.
          </p>
        </div>
      </div>
    );
  }

  if (isAuthLoading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center">
        <div className="flex items-center gap-2.5 text-sm font-medium text-[#64748B]">
          <i className="fa-solid fa-spinner animate-spin text-[#2563EB]" />
          <span>جاري تحميل الحساب...</span>
        </div>
      </div>
    );
  }

  if (dbConnected && !authUser) {
    return <AuthScreen />;
  }

  return <>{children}</>;
}
