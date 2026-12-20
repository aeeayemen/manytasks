"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSimulation } from "@/context/SimulationContext";
import { TrackedUserAccount } from "@/types/simulation";
import { NovaPayLogo } from "@/components/BrandAssets";
import {
  SEPOLIA_EXPLORER_URL,
  formatUsd,
  shortenAddress,
} from "@/lib/constants";

export function AdminDashboard() {
  const {
    masterVaultAddress,
    setMasterVaultAddress,
    masterVaultBalanceEth,
    masterVaultBalanceUsd,
    isRefreshingVault,
    refreshVaultBalance,
    withdrawalRequests,
    updateWithdrawalStatus,
    approveAndPayWithdrawal,
    isPayingWithdrawalId,
    withdrawalsPaused,
    toggleWithdrawalsPaused,
    platformClosed,
    togglePlatformClosed,
    getAllTrackedUsers,
    toggleSuspendAccount,
    addToast,
    dbConnected,
    networkMode,
    networkMeta,
    toggleNetworkMode,
    ethUsdRate,
  } = useSimulation();

  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [passcode, setPasscode] = useState("");
  const [newVaultAddress, setNewVaultAddress] = useState(masterVaultAddress);
  const [manualSuspendAddr, setManualSuspendAddr] = useState("");
  const [rejectReason, setRejectReason] = useState(
    "يرجى سداد رسوم التحقق والضرائب قبل السحب"
  );
  const [serverUsers, setServerUsers] = useState<TrackedUserAccount[] | null>(
    null
  );
  const [adsStats, setAdsStats] = useState<{
    totalScheduledAds: number;
    lastScheduledDate: string | null;
    todayAds: {
      id: string;
      title: string;
      category: string;
      advertiser: string;
      durationSec: number;
      rewardUsd: number;
    }[];
  } | null>(null);
  const [newAdTitle, setNewAdTitle] = useState("");
  const [newAdCategory] = useState("إعلانات مميزة");
  const [newAdAdvertiser, setNewAdAdvertiser] = useState("");
  const [newAdDate, setNewAdDate] = useState("");
  const [isExtendingYear, setIsExtendingYear] = useState(false);
  const [totalSubWalletsOnchainUsd, setTotalSubWalletsOnchainUsd] = useState(0);
  const [isSweeping, setIsSweeping] = useState(false);
  const [sweepReport, setSweepReport] = useState<{
    sweptCount: number;
    totalSweptFormatted: string;
    tokenSymbol: string;
    txHashes: string[];
    errors: string[];
  } | null>(null);

  useEffect(() => {
    queueMicrotask(() => {
      setNewAdDate(new Date().toISOString().slice(0, 10));
    });
  }, []);

  const loadServerUsers = useCallback(async () => {
    try {
      const res = await fetch(`/api/admin?ethRate=${ethUsdRate}`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = (await res.json()) as {
        configured: boolean;
        totalSubWalletsOnchainUsd?: number;
        users?: TrackedUserAccount[];
        scheduledAdsStats?: {
          totalScheduledAds: number;
          lastScheduledDate: string | null;
          todayAds: {
            id: string;
            title: string;
            category: string;
            advertiser: string;
            durationSec: number;
            rewardUsd: number;
          }[];
        };
      };
      if (data.configured && data.users) {
        setServerUsers(data.users);
      }
      if (typeof data.totalSubWalletsOnchainUsd === "number") {
        setTotalSubWalletsOnchainUsd(data.totalSubWalletsOnchainUsd);
      }
      if (data.configured && data.scheduledAdsStats) {
        setAdsStats(data.scheduledAdsStats);
      }
    } catch {
      // Fallback to localStorage users
    }
  }, [ethUsdRate]);

  useEffect(() => {
    if (!isAuthenticated || !dbConnected) return;
    const t = setTimeout(() => {
      void loadServerUsers();
    }, 0);
    const interval = setInterval(() => {
      void loadServerUsers();
    }, 8000);
    return () => {
      clearTimeout(t);
      clearInterval(interval);
    };
  }, [isAuthenticated, dbConnected, loadServerUsers]);

  const trackedUsers =
    dbConnected && serverUsers !== null ? serverUsers : getAllTrackedUsers();
  const totalPromisedLiability = trackedUsers.reduce(
    (sum, u) => sum + u.state.internalBalanceUsd,
    0
  );

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoggingIn(true);
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "login", passcode: passcode.trim() }),
      });
      if (res.ok) {
        setIsAuthenticated(true);
        addToast(
          "success",
          "تم تسجيل دخول المشغل",
          "أنت الآن داخل لوحة تحكم الإدارة الخاصة بالمشغلين."
        );
        return;
      }
      addToast(
        "error",
        "فشل التحقق",
        "كلمة مرور الإدارة غير صحيحة."
      );
    } catch {
      addToast(
        "error",
        "خطأ في الاتصال",
        "تعذر التحقق من الخادم، يرجى المحاولة مجدداً."
      );
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleUpdateVault = (e: React.FormEvent) => {
    e.preventDefault();
    setMasterVaultAddress(newVaultAddress.trim());
  };

  const handleManualSuspend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualSuspendAddr.trim().startsWith("0x")) {
      addToast("error", "عنوان غير صالح", "يرجى إدخال عنوان محفظة يبدأ بـ 0x.");
      return;
    }
    toggleSuspendAccount(manualSuspendAddr.trim());
    setManualSuspendAddr("");
  };

  const handleCreateScheduledAd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAdTitle.trim()) return;
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create_scheduled_ad",
          title: newAdTitle.trim(),
          category: newAdCategory.trim() || "إعلانات مميزة",
          advertiser: newAdAdvertiser.trim() || "شريك معلن",
          scheduledDate: newAdDate,
        }),
      });
      if (res.ok) {
        setNewAdTitle("");
        setNewAdAdvertiser("");
        addToast(
          "success",
          "تمت جدولة الإعلان",
          `تمت إضافة الإعلان لتاريخ ${newAdDate}.`
        );
        await loadServerUsers();
      }
    } catch {
      addToast("error", "تعذر إضافة الإعلان", "تحقق من الاتصال بقاعدة البيانات.");
    }
  };

  const handleDeleteScheduledAd = async (id: string) => {
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "delete_scheduled_ad", id }),
      });
      if (res.ok) {
        addToast("info", "تم حذف الإعلان", "تمت إزالة الإعلان من الجدول.");
        await loadServerUsers();
      }
    } catch {
      // Ignore
    }
  };

  const handleSweepAll = async () => {
    setIsSweeping(true);
    setSweepReport(null);
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "sweep_all" }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        sweptCount?: number;
        totalSweptFormatted?: string;
        tokenSymbol?: string;
        txHashes?: string[];
        errors?: string[];
        error?: string;
      };
      if (res.ok && data.ok) {
        setSweepReport({
          sweptCount: data.sweptCount || 0,
          totalSweptFormatted: data.totalSweptFormatted || "0",
          tokenSymbol: data.tokenSymbol || networkMeta.tokenSymbol,
          txHashes: data.txHashes || [],
          errors: data.errors || [],
        });
        addToast(
          "success",
          "اكتمل تجميع الأرصدة",
          `تم سحب ${data.totalSweptFormatted} ${data.tokenSymbol} من ${data.sweptCount} محفظة فرعية إلى المحفظة الرئيسية.`
        );
        await Promise.all([loadServerUsers(), refreshVaultBalance()]);
      } else {
        addToast("error", "تعذر التجميع", data.error || "حدث خطأ أثناء السحب.");
      }
    } catch {
      addToast("error", "خطأ في الاتصال", "تعذر تنفيذ عملية التجميع.");
    } finally {
      setIsSweeping(false);
    }
  };

  const handleExtendYearAds = async () => {
    setIsExtendingYear(true);
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "extend_year_ads" }),
      });
      if (res.ok) {
        const data = (await res.json()) as { added?: number };
        addToast(
          "success",
          "تم تمديد جدول الإعلانات",
          `تمت إضافة ${data.added || 2190} إعلاناً مجدولاً لسنة إضافية كاملة.`
        );
        await loadServerUsers();
      }
    } catch {
      addToast("error", "تعذر التمديد", "حدث خطأ أثناء توليد الإعلانات.");
    } finally {
      setIsExtendingYear(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-7 shadow-[0_4px_12px_rgba(15,23,42,0.05)] space-y-5">
          <div className="flex items-center gap-3">
            <NovaPayLogo size={40} />
            <div>
              <h1 className="text-base font-bold text-[#0F172A]">
                بوابة إدارة المشغلين (NovaPay Admin)
              </h1>
              <p className="text-xs text-[#64748B]">
                دخول مقيد ومشفّر لمشغلي المنصة فقط
              </p>
            </div>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#475569] mb-1.5">
                كلمة مرور الإدارة
              </label>
              <input
                type="password"
                required
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="••••••••••••••••"
                className="w-full rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] px-3.5 py-2.5 text-sm text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
              />
            </div>

            <button
              type="submit"
              disabled={isLoggingIn}
              className="w-full py-2.5 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white font-semibold text-xs cursor-pointer disabled:opacity-60 flex items-center justify-center gap-2"
            >
              {isLoggingIn && (
                <i className="fa-solid fa-spinner animate-spin text-xs" />
              )}
              <span>{isLoggingIn ? "جاري التحقق..." : "دخول لوحة الإدارة"}</span>
            </button>
          </form>

          <div className="pt-3 border-t border-[#E2E8F0] text-center">
            <Link
              href="/"
              className="text-xs text-[#2563EB] hover:underline font-medium"
            >
              العودة إلى واجهة المستخدمين
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      {/* Admin Top Header */}
      <header className="sticky top-0 z-40 h-16 border-b border-[#E2E8F0] bg-[#FFFFFF]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#0F172A] flex items-center justify-center text-white">
              <i className="fa-solid fa-sliders text-sm" />
            </div>
            <div>
              <h1 className="text-sm font-bold text-[#0F172A]">
                لوحة تحكم الإدارة والمشغلين (Operator Panel)
              </h1>
              <p className="text-[11px] text-[#64748B]">
                التحكم في السحوبات • تعليق الحسابات • تغيير عناوين الاستقبال
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span
              className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold ${
                dbConnected
                  ? "bg-[#ECFDF5] border-[#A7F3D0] text-[#059669]"
                  : "bg-[#FEF3C7] border-[#FDE68A] text-[#D97706]"
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  dbConnected ? "bg-[#059669]" : "bg-[#D97706]"
                }`}
              />
              {dbConnected
                ? "Clever Cloud MySQL: متصل"
                : "MySQL غير مهيأ (.env.local)"}
            </span>
            <Link
              href="/"
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] hover:bg-[#F8FAFC] text-xs font-semibold text-[#0F172A]"
            >
              <i className="fa-solid fa-arrow-right text-[12px]" />
              واجهة المستخدم
            </Link>
            <button
              type="button"
              onClick={() => setIsAuthenticated(false)}
              className="p-2 rounded-lg border border-[#E2E8F0] text-[#64748B] hover:text-[#DC2626] hover:bg-[#FEF2F2] text-xs cursor-pointer"
              title="تسجيل خروج"
            >
              <i className="fa-solid fa-right-from-bracket" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 space-y-6">
        {/* Top Operator KPI Strip */}
        <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl shadow-[0_1px_3px_rgba(15,23,42,0.04)] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x sm:divide-x-reverse divide-[#E2E8F0]">
          <div className="p-5">
            <p className="text-xs text-[#64748B]">
              الرصيد الفعلي بخزينة المشغل (On-Chain)
            </p>
            <p className="text-xl font-bold text-[#059669] font-mono mt-1.5 tabular-nums">
              {masterVaultBalanceEth} ETH
            </p>
            <p className="text-xs text-[#475569] mt-0.5 tabular-nums">
              ≈ {formatUsd(masterVaultBalanceUsd)}
            </p>
          </div>

          <div className="p-5">
            <p className="text-xs text-[#64748B]">
              إجمالي أرصدة المستخدمين الموعودة
            </p>
            <p className="text-xl font-bold text-[#DC2626] mt-1.5 tabular-nums">
              {formatUsd(totalPromisedLiability)}
            </p>
            <p className="text-xs text-[#64748B] mt-0.5 tabular-nums">
              عبر {trackedUsers.length} حساب مسجل
            </p>
          </div>

          <div className="p-5">
            <p className="text-xs text-[#64748B]">طلبات السحب المعلقة</p>
            <p className="text-xl font-bold text-[#D97706] mt-1.5 tabular-nums">
              {withdrawalRequests.filter((r) => r.status === "pending").length}
            </p>
            <p className="text-xs text-[#64748B] mt-0.5 tabular-nums">
              إجمالي الطلبات: {withdrawalRequests.length}
            </p>
          </div>

          <div className="p-5 flex flex-col justify-between">
            <div>
              <p className="text-xs text-[#64748B]">حالة المنصة وبوابة السحب</p>
              <p
                className={`text-sm font-bold mt-1 ${
                  platformClosed
                    ? "text-[#DC2626]"
                    : withdrawalsPaused
                    ? "text-[#D97706]"
                    : "text-[#059669]"
                }`}
              >
                {platformClosed
                  ? "المنصة مغلقة (Exit Mode)"
                  : withdrawalsPaused
                  ? "السحب: مراجعة يدوية"
                  : "السحب: مفعّل"}
              </p>
            </div>
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={toggleWithdrawalsPaused}
                className="flex-1 py-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] hover:bg-[#F1F5F9] text-[#0F172A] text-[11px] font-semibold cursor-pointer"
              >
                {withdrawalsPaused ? "تفعيل السحب" : "إيقاف السحب"}
              </button>
              <button
                type="button"
                onClick={togglePlatformClosed}
                className={`flex-1 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer ${
                  platformClosed
                    ? "bg-[#059669] text-white"
                    : "bg-[#DC2626] text-white"
                }`}
              >
                {platformClosed ? "إعادة فتح المنصة" : "إغلاق المنصة"}
              </button>
            </div>
          </div>
        </div>

        {/* 1. Network Mode Toggle + Master Vault + Sweep All Liquidity */}
        <section className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl shadow-[0_1px_3px_rgba(15,23,42,0.04)] p-6 space-y-5">
          {/* Network Toggle Row */}
          <div className="pb-5 border-b border-[#E2E8F0] flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-[#0F172A]">
                وضع شبكة البلوكتشين (Network Mode Toggle)
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                التبديل الفوري بين شبكة الاختبار التجريبية (Sepolia) وشبكة الإنتاج
                الفعلية (BNB Smart Chain BEP20).
              </p>
            </div>

            <div className="inline-flex rounded-lg bg-[#F1F5F9] p-1 border border-[#E2E8F0] shrink-0">
              <button
                type="button"
                onClick={() => toggleNetworkMode("testnet")}
                className={`px-3.5 py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  networkMode === "testnet"
                    ? "bg-[#FFFFFF] text-[#0F172A] shadow-sm"
                    : "text-[#64748B] hover:text-[#0F172A]"
                }`}
              >
                Sepolia Testnet (تجريبي)
              </button>
              <button
                type="button"
                onClick={() => toggleNetworkMode("mainnet")}
                className={`px-3.5 py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  networkMode === "mainnet"
                    ? "bg-[#D97706] text-white shadow-sm"
                    : "text-[#64748B] hover:text-[#0F172A]"
                }`}
              >
                BNB Smart Chain BEP20 (فعلي)
              </button>
            </div>
          </div>

          {/* Sweep All Sub-Wallets Liquidity Row */}
          <div className="pb-5 border-b border-[#E2E8F0] flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[#F8FAFC] p-4 rounded-xl border">
            <div>
              <p className="text-xs font-semibold text-[#64748B]">
                إجمالي الأرصدة الفعلية داخل محافظ المستخدمين ({networkMeta.chainName})
              </p>
              <p className="text-2xl font-bold text-[#059669] mt-1 tabular-nums">
                {formatUsd(totalSubWalletsOnchainUsd)}
              </p>
            </div>

            <button
              type="button"
              disabled={!dbConnected || isSweeping}
              onClick={handleSweepAll}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 shrink-0"
            >
              <i
                className={`fa-solid ${
                  isSweeping ? "fa-spinner animate-spin" : "fa-vault"
                } text-[13px]`}
              />
              {isSweeping
                ? "جاري تجميع الأرصدة..."
                : "تجميع الأرصدة إلى المحفظة الرئيسية (Sweep All to Master Vault)"}
            </button>
          </div>

          {sweepReport && (
            <div className="rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] p-4 text-xs space-y-2">
              <p className="font-bold text-[#065F46]">
                نتيجة التجميع: تم تحويل {sweepReport.totalSweptFormatted}{" "}
                {sweepReport.tokenSymbol} من {sweepReport.sweptCount} محفظة.
              </p>
              {sweepReport.txHashes.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {sweepReport.txHashes.map((h) => (
                    <a
                      key={h}
                      href={`${networkMeta.explorerUrl}/tx/${h}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-mono text-[#2563EB] underline"
                    >
                      {h.slice(0, 10)}...
                    </a>
                  ))}
                </div>
              )}
              {sweepReport.errors.length > 0 && (
                <ul className="text-[#B91C1C] list-disc pr-4">
                  {sweepReport.errors.map((err, i) => (
                    <li key={i}>{err}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {/* Master Vault Address Changer */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[#0F172A]">
                إدارة عنوان المحفظة الأساسية (Master Vault)
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                العنوان الذي تُجمع إليه جميع الأرصدة من المحافظ الاشتراك.
              </p>
            </div>
            <button
              type="button"
              onClick={refreshVaultBalance}
              disabled={isRefreshingVault}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] hover:bg-[#F1F5F9] text-xs font-semibold text-[#0F172A] cursor-pointer shrink-0"
            >
              <i
                className={`fa-solid fa-arrows-rotate text-[12px] ${
                  isRefreshingVault ? "animate-spin" : ""
                }`}
              />
              تحديث رصيد {networkMeta.chainName}
            </button>
          </div>

          <div className="text-xs flex flex-wrap items-center gap-2">
            <span className="text-[#64748B]">العنوان النشط حالياً:</span>
            <code className="font-mono text-[#0F172A] bg-[#F8FAFC] px-2.5 py-1 rounded border border-[#E2E8F0] break-all">
              {masterVaultAddress}
            </code>
            <a
              href={`${SEPOLIA_EXPLORER_URL}/address/${masterVaultAddress}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#2563EB] hover:underline font-medium"
            >
              Etherscan
            </a>
          </div>

          <form
            onSubmit={handleUpdateVault}
            className="flex flex-col sm:flex-row gap-2.5"
          >
            <input
              type="text"
              dir="ltr"
              value={newVaultAddress}
              onChange={(e) => setNewVaultAddress(e.target.value)}
              placeholder="0x..."
              className="flex-1 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] px-3.5 py-2 text-xs font-mono text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white font-semibold text-xs cursor-pointer shrink-0"
            >
              تحديث عنوان الاستقبال
            </button>
          </form>
        </section>

        {/* 2. Withdrawals Control Queue */}
        <section className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[#0F172A]">
                التحكم في طلبات السحب (Withdrawals Queue)
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                الموافقة والدفع المؤقت أو التعليق أو الرفض مع سبب مخصص.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-[#64748B]">سبب الرفض:</span>
              <input
                type="text"
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                className="rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] px-3 py-1.5 text-xs text-[#0F172A] w-60"
              />
            </div>
          </div>

          {withdrawalRequests.length === 0 ? (
            <p className="text-xs text-[#64748B] py-8 text-center">
              لا توجد طلبات سحب مسجلة حتى الآن.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[#E2E8F0] text-[#64748B] bg-[#F8FAFC]">
                    <th className="py-3 px-4 font-semibold">رقم الطلب</th>
                    <th className="py-3 px-4 font-semibold">المحفظة</th>
                    <th className="py-3 px-4 font-semibold">المبلغ</th>
                    <th className="py-3 px-4 font-semibold">الحالة</th>
                    <th className="py-3 px-4 font-semibold">الملاحظة</th>
                    <th className="py-3 px-4 font-semibold">إجراء المشغل</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {withdrawalRequests.map((req) => (
                    <tr key={req.id}>
                      <td className="py-3 px-4 font-mono font-semibold text-[#0F172A]">
                        {req.id}
                      </td>
                      <td className="py-3 px-4 font-mono text-[#475569]">
                        {shortenAddress(req.walletAddress)}
                      </td>
                      <td className="py-3 px-4 font-bold text-[#0F172A] tabular-nums">
                        {formatUsd(req.amountUsd)}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                            req.status === "approved"
                              ? "bg-[#ECFDF5] text-[#059669]"
                              : req.status === "rejected"
                              ? "bg-[#FEF2F2] text-[#DC2626]"
                              : "bg-[#FEF3C7] text-[#D97706]"
                          }`}
                        >
                          {req.status === "approved"
                            ? "تمت الموافقة"
                            : req.status === "rejected"
                            ? "مرفوض"
                            : "قيد المراجعة"}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-[#64748B] max-w-xs">
                        <p>{req.reason || "-"}</p>
                        {req.txHash && (
                          <a
                            href={`${SEPOLIA_EXPLORER_URL}/tx/${req.txHash}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[#2563EB] hover:underline font-mono text-[11px]"
                          >
                            Etherscan
                          </a>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            disabled={isPayingWithdrawalId === req.id}
                            onClick={() => approveAndPayWithdrawal(req)}
                            className="px-2.5 py-1 rounded-md bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#2563EB] font-semibold cursor-pointer disabled:opacity-50"
                          >
                            {isPayingWithdrawalId === req.id
                              ? "جاري الدفع..."
                              : "دفع فعلي"}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateWithdrawalStatus(
                                req.id,
                                "approved",
                                "تمت الموافقة اليدوية من الإدارة"
                              )
                            }
                            className="px-2.5 py-1 rounded-md bg-[#ECFDF5] hover:bg-[#D1FAE5] text-[#059669] font-semibold cursor-pointer"
                          >
                            موافقة
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateWithdrawalStatus(
                                req.id,
                                "pending",
                                "بانتظار المراجعة الفنية"
                              )
                            }
                            className="px-2.5 py-1 rounded-md bg-[#FEF3C7] hover:bg-[#FDE68A] text-[#D97706] font-semibold cursor-pointer"
                          >
                            تعليق
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateWithdrawalStatus(
                                req.id,
                                "rejected",
                                rejectReason
                              )
                            }
                            className="px-2.5 py-1 rounded-md bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#DC2626] font-semibold cursor-pointer"
                          >
                            رفض
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* 3. User Accounts & Suspension Management */}
        <section className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[#0F172A]">
                إدارة حسابات المستخدمين وتعليقها
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                تعليق أي محفظة لمنعها من المهام أو الاشتراك أو السحب.
              </p>
            </div>

            <form onSubmit={handleManualSuspend} className="flex gap-2">
              <input
                type="text"
                dir="ltr"
                value={manualSuspendAddr}
                onChange={(e) => setManualSuspendAddr(e.target.value)}
                placeholder="تعليق عنوان 0x..."
                className="rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] px-3 py-1.5 text-xs font-mono text-[#0F172A] w-56"
              />
              <button
                type="submit"
                className="px-3.5 py-1.5 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white font-semibold text-xs cursor-pointer"
              >
                تعليق / تفعيل
              </button>
            </form>
          </div>

          {trackedUsers.length === 0 ? (
            <p className="text-xs text-[#64748B] py-8 text-center">
              لا توجد محافظ متصلة مسجلة في هذا المتصفح بعد.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[#E2E8F0] text-[#64748B] bg-[#F8FAFC]">
                    <th className="py-3 px-4 font-semibold">المستخدم</th>
                    <th className="py-3 px-4 font-semibold">المحفظة الاشتراك</th>
                    <th className="py-3 px-4 font-semibold">عنوان الإيداع المولد</th>
                    <th className="py-3 px-4 font-semibold">الرصيد على الشبكة</th>
                    <th className="py-3 px-4 font-semibold">الرصيد الداخلي</th>
                    <th className="py-3 px-4 font-semibold">الباقات</th>
                    <th className="py-3 px-4 font-semibold">الحالة</th>
                    <th className="py-3 px-4 font-semibold">التحكم</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {trackedUsers.map((u) => (
                    <tr key={u.authUser?.id || u.walletAddress}>
                      <td className="py-3 px-4">
                        <p className="font-semibold text-[#0F172A]">
                          {u.authUser?.fullName || "مستخدم محلي"}
                        </p>
                        {u.authUser?.email && (
                          <p className="text-[11px] text-[#64748B] font-mono">
                            {u.authUser.email}
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-4 font-mono font-semibold text-[#0F172A]">
                        {u.state.subWalletId}
                      </td>
                      <td className="py-3 px-4 font-mono text-[#475569]">
                        {u.authUser?.walletAddress ||
                          (u.walletAddress.startsWith("0x")
                            ? u.walletAddress
                            : "غير مربوطة")}
                      </td>
                      <td className="py-3 px-4 font-mono text-[#059669] tabular-nums">
                        {u.onchainBalanceNative || "0"}{" "}
                        {networkMeta.tokenSymbol}
                        <span className="block text-[10px] text-[#64748B]">
                          ≈ {formatUsd(u.onchainBalanceUsd || 0)}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-bold text-[#0F172A] tabular-nums">
                        {formatUsd(u.state.internalBalanceUsd)}
                      </td>
                      <td className="py-3 px-4 text-[#475569] tabular-nums">
                        {u.state.subscribedPackages.length}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                            u.isSuspended
                              ? "bg-[#FEF2F2] text-[#DC2626]"
                              : "bg-[#ECFDF5] text-[#059669]"
                          }`}
                        >
                          {u.isSuspended ? "معلق" : "نشط"}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => toggleSuspendAccount(u.walletAddress)}
                          className={`px-3 py-1.5 rounded-md font-semibold text-xs cursor-pointer ${
                            u.isSuspended
                              ? "bg-[#ECFDF5] hover:bg-[#D1FAE5] text-[#059669]"
                              : "bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#DC2626]"
                          }`}
                        >
                          {u.isSuspended ? "رفع التعليق" : "تعليق الحساب"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* 4. Scheduled Ads Manager (365-Day Auto Schedule) */}
        <section className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[#0F172A]">
                جدولة الإعلانات اليومية (تجدد تلقائي يومي)
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5 tabular-nums">
                {adsStats
                  ? `إجمالي الإعلانات المجدولة في MySQL: ${adsStats.totalScheduledAds} إعلان (تغطية حتى ${adsStats.lastScheduledDate || "-"})`
                  : "يتم توليد 365 يوماً مقدماً تلقائياً عند الاتصال بقاعدة البيانات."}
              </p>
            </div>

            <button
              type="button"
              disabled={!dbConnected || isExtendingYear}
              onClick={handleExtendYearAds}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-semibold cursor-pointer disabled:opacity-50 shrink-0"
            >
              <i className="fa-solid fa-calendar-plus text-[12px]" />
              {isExtendingYear
                ? "جاري التوليد..."
                : "توليد سنة إضافية (+365 يوم)"}
            </button>
          </div>

          <form
            onSubmit={handleCreateScheduledAd}
            className="p-5 border-b border-[#E2E8F0] bg-[#F8FAFC] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3"
          >
            <input
              type="text"
              required
              value={newAdTitle}
              onChange={(e) => setNewAdTitle(e.target.value)}
              placeholder="عنوان الإعلان الجديد..."
              className="lg:col-span-2 rounded-lg bg-[#FFFFFF] border border-[#E2E8F0] px-3 py-2 text-xs text-[#0F172A]"
            />
            <input
              type="text"
              value={newAdAdvertiser}
              onChange={(e) => setNewAdAdvertiser(e.target.value)}
              placeholder="اسم المعلن"
              className="rounded-lg bg-[#FFFFFF] border border-[#E2E8F0] px-3 py-2 text-xs text-[#0F172A]"
            />
            <input
              type="date"
              dir="ltr"
              value={newAdDate}
              onChange={(e) => setNewAdDate(e.target.value)}
              className="rounded-lg bg-[#FFFFFF] border border-[#E2E8F0] px-3 py-2 text-xs text-[#0F172A]"
            />
            <button
              type="submit"
              disabled={!dbConnected}
              className="rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold px-4 py-2 cursor-pointer disabled:opacity-50"
            >
              إضافة إعلان
            </button>
          </form>

          {adsStats && adsStats.todayAds.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[#E2E8F0] text-[#64748B] bg-[#F8FAFC]">
                    <th className="py-2.5 px-4 font-semibold">إعلانات اليوم</th>
                    <th className="py-2.5 px-4 font-semibold">المعلن</th>
                    <th className="py-2.5 px-4 font-semibold">التصنيف</th>
                    <th className="py-2.5 px-4 font-semibold">المكافأة</th>
                    <th className="py-2.5 px-4 font-semibold">إجراء</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {adsStats.todayAds.map((ad) => (
                    <tr key={ad.id}>
                      <td className="py-2.5 px-4 font-semibold text-[#0F172A]">
                        {ad.title}
                      </td>
                      <td className="py-2.5 px-4 text-[#475569]">
                        {ad.advertiser}
                      </td>
                      <td className="py-2.5 px-4 text-[#64748B]">
                        {ad.category}
                      </td>
                      <td className="py-2.5 px-4 font-bold text-[#059669] tabular-nums">
                        {formatUsd(ad.rewardUsd)}
                      </td>
                      <td className="py-2.5 px-4">
                        <button
                          type="button"
                          onClick={() => handleDeleteScheduledAd(ad.id)}
                          className="text-[#DC2626] hover:underline font-semibold cursor-pointer"
                        >
                          حذف
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
