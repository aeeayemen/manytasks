"use client";

import { useEffect, useState } from "react";
import { useSimulation } from "@/context/SimulationContext";

export function AuthScreen() {
  const { syncFromServer, addToast } = useSimulation();
  const [mode, setMode] = useState<"login" | "register">("register");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [refCode, setRefCode] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const ref = new URLSearchParams(window.location.search).get("ref");
    if (ref) {
      queueMicrotask(() => {
        setRefCode(ref);
        setMode("register");
      });
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const endpoint =
        mode === "register" ? "/api/auth/register" : "/api/auth/login";
      const payload =
        mode === "register"
          ? { fullName, email, phone, password, ref: refCode }
          : { email, password };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        user?: { fullName: string; subWalletId: string };
      };

      if (!res.ok || !data.ok) {
        addToast(
          "error",
          mode === "register" ? "تعذر إنشاء الحساب" : "تعذر تسجيل الدخول",
          data.error || "يرجى التحقق من البيانات المدخلة."
        );
        return;
      }

      addToast(
        "success",
        mode === "register"
          ? `مرحباً بك يا ${data.user?.fullName}!`
          : "تم تسجيل الدخول بنجاح",
        mode === "register"
          ? `تم إنشاء محفظتك الفرعية (${data.user?.subWalletId}) بنجاح.`
          : "تم تحميل بيانات حسابك ومحفظتك الفرعية."
      );

      await syncFromServer();
    } catch {
      addToast("error", "خطأ في الاتصال", "تعذر الاتصال بالخادم.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl shadow-[0_4px_16px_rgba(15,23,42,0.05)] overflow-hidden">
        {/* Brand Header */}
        <div className="px-7 pt-7 pb-5 border-b border-[#E2E8F0]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#0F172A] flex items-center justify-center text-white text-base font-bold">
              N
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold text-[#0F172A]">نوفا باي</h1>
                <span className="text-[11px] font-mono font-semibold text-[#64748B]">
                  NovaPay
                </span>
              </div>
              <p className="text-xs text-[#64748B]">
                منصة العوائد الذكية 
              </p>
            </div>
          </div>

          {/* Mode Tabs */}
          <div className="grid grid-cols-2 gap-1 bg-[#F1F5F9] p-1 rounded-lg mt-5">
            <button
              type="button"
              onClick={() => setMode("register")}
              className={`py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                mode === "register"
                  ? "bg-[#FFFFFF] text-[#0F172A] shadow-sm"
                  : "text-[#64748B] hover:text-[#0F172A]"
              }`}
            >
              إنشاء حساب جديد
            </button>
            <button
              type="button"
              onClick={() => setMode("login")}
              className={`py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                mode === "login"
                  ? "bg-[#FFFFFF] text-[#0F172A] shadow-sm"
                  : "text-[#64748B] hover:text-[#0F172A]"
              }`}
            >
              تسجيل الدخول
            </button>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-7 space-y-4">
          {mode === "register" && (
            <>
              <div>
                <label className="block text-xs font-semibold text-[#475569] mb-1.5">
                  الاسم الكامل
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="مثال: أحمد محمد"
                  className="w-full rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] px-3.5 py-2.5 text-sm text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#475569] mb-1.5">
                  رقم الجوال (اختياري)
                </label>
                <input
                  type="tel"
                  dir="ltr"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+966 5X XXX XXXX"
                  className="w-full rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] px-3.5 py-2.5 text-sm text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                />
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#475569] mb-1.5">
              البريد الإلكتروني
            </label>
            <input
              type="email"
              required
              dir="ltr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="w-full rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] px-3.5 py-2.5 text-sm text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#475569] mb-1.5">
              كلمة المرور
            </label>
            <input
              type="password"
              required
              minLength={6}
              dir="ltr"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] px-3.5 py-2.5 text-sm text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
            />
          </div>

          {mode === "register" && refCode && (
            <div className="rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] px-3 py-2 text-xs text-[#2563EB] flex items-center justify-between">
              <span>مسجل عبر رمز دعوة:</span>
              <code className="font-mono font-semibold">{refCode}</code>
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-2.5 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white font-semibold text-sm transition-colors cursor-pointer disabled:opacity-60"
          >
            {isSubmitting
              ? "جاري المعالجة..."
              : mode === "register"
              ? "توليد المحفظة الفرعية"
              : "تسجيل الدخول"}
          </button>
        </form>
      </div>
    </div>
  );
}
