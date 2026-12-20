"use client";

import { useEffect, useState } from "react";
import { useSimulation } from "@/context/SimulationContext";
import { usePreferences } from "@/context/PreferencesContext";
import { MetaMaskSponsorBadge, NovaPayLogo } from "@/components/BrandAssets";

export function AuthScreen() {
  const { syncFromServer, addToast } = useSimulation();
  const { t, toggleLang, theme, toggleTheme } = usePreferences();
  const [mode, setMode] = useState<"login" | "register">("register");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [refCode, setRefCode] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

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
    setErrorMessage(null);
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
        const msg = data.error || "Please check your details.";
        setErrorMessage(msg);
        addToast("error", t.brand.name, msg);
        return;
      }

      addToast(
        "success",
        data.user?.fullName || t.brand.name,
        data.user?.subWalletId || ""
      );

      await syncFromServer();
    } catch {
      const msg = "Connection error. Please try again.";
      setErrorMessage(msg);
      addToast("error", t.brand.name, msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl shadow-[0_4px_16px_rgba(15,23,42,0.05)] overflow-hidden">
        {/* Brand Header */}
        <div className="px-7 pt-7 pb-5 border-b border-[#E2E8F0]">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <NovaPayLogo size={40} />
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-lg font-bold text-[#0F172A]">
                    {t.brand.name}
                  </h1>
                  <span className="text-[11px] font-mono font-semibold text-[#64748B]">
                    {t.brand.english}
                  </span>
                </div>
                <p className="text-xs text-[#64748B]">{t.auth.subtitle}</p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={toggleTheme}
                className="p-1.5 rounded-lg border border-[#E2E8F0] text-[#475569] hover:text-[#0F172A] text-xs cursor-pointer"
                title={t.header.toggleTheme}
              >
                <i
                  className={`fa-solid ${
                    theme === "dark" ? "fa-sun text-amber-400" : "fa-moon"
                  }`}
                />
              </button>
              <button
                type="button"
                onClick={toggleLang}
                className="px-2 py-1 rounded-lg border border-[#E2E8F0] text-[#0F172A] text-[11px] font-bold cursor-pointer"
              >
                {t.header.toggleLang}
              </button>
            </div>
          </div>

          {/* Mode Tabs */}
          <div className="grid grid-cols-2 gap-1 bg-[#F1F5F9] p-1 rounded-lg mt-5">
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setErrorMessage(null);
              }}
              className={`py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                mode === "register"
                  ? "bg-[#FFFFFF] text-[#0F172A] shadow-sm"
                  : "text-[#64748B] hover:text-[#0F172A]"
              }`}
            >
              {t.auth.registerTab}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setErrorMessage(null);
              }}
              className={`py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                mode === "login"
                  ? "bg-[#FFFFFF] text-[#0F172A] shadow-sm"
                  : "text-[#64748B] hover:text-[#0F172A]"
              }`}
            >
              {t.auth.loginTab}
            </button>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-7 space-y-4">
          {errorMessage && (
            <div
              role="alert"
              className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-3 flex items-start gap-2.5 text-xs text-[#991B1B]"
            >
              <i className="fa-solid fa-circle-exclamation text-[#DC2626] text-sm mt-0.5 shrink-0" />
              <div className="flex-1 space-y-1">
                <p className="font-semibold leading-relaxed">{errorMessage}</p>
                {mode === "register" &&
                  errorMessage.includes("مسجل مسبقاً") && (
                    <button
                      type="button"
                      onClick={() => {
                        setMode("login");
                        setErrorMessage(null);
                      }}
                      className="text-[#2563EB] hover:underline font-bold cursor-pointer"
                    >
                      {t.auth.goToLogin}
                    </button>
                  )}
              </div>
            </div>
          )}

          {mode === "register" && (
            <>
              <div>
                <label className="block text-xs font-semibold text-[#475569] mb-1.5">
                  {t.auth.fullName}
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={t.auth.fullNamePlaceholder}
                  className="w-full rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] px-3.5 py-2.5 text-sm text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#475569] mb-1.5">
                  {t.auth.phone}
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
              {t.auth.email}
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
              {t.auth.password}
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
              <span>{t.auth.refBanner}</span>
              <code className="font-mono font-semibold">{refCode}</code>
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-2.5 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white font-semibold text-sm transition-colors cursor-pointer disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {isSubmitting && (
              <i className="fa-solid fa-spinner animate-spin text-xs" />
            )}
            <span>
              {isSubmitting
                ? t.auth.processing
                : mode === "register"
                ? t.auth.registerBtn
                : t.auth.loginBtn}
            </span>
          </button>

          <div className="pt-3 border-t border-[#E2E8F0] flex justify-center">
            <MetaMaskSponsorBadge compact />
          </div>
        </form>
      </div>
    </div>
  );
}
