"use client";

import { useSimulation } from "@/context/SimulationContext";
import { shortenAddress } from "@/lib/constants";
import { DashboardTab } from "@/components/Sidebar";

const TAB_LABELS: Record<DashboardTab, string> = {
  overview: "نظرة عامة والمحفظة",
  ads: "مهام الإعلانات اليومية",
  packages: "باقات الاشتراك",
  referrals: "نظام الإحالات",
};

interface TopHeaderProps {
  activeTab: DashboardTab;
  onOpenMobileMenu: () => void;
}

export function TopHeader({ activeTab, onOpenMobileMenu }: TopHeaderProps) {
  const {
    account,
    isCorrectNetwork,
    isConnecting,
    userBalanceEth,
    connectWallet,
    disconnectWallet,
    switchToSepolia,
    authUser,
    logoutAccount,
  } = useSimulation();

  return (
    <header className="sticky top-0 z-20 h-16 bg-[#FFFFFF] border-b border-[#E2E8F0] px-4 sm:px-6 flex items-center justify-between gap-3">
      {/* Right: Mobile Menu + Breadcrumb + Compact Inline Educational Notice */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 rounded-lg border border-[#E2E8F0] text-[#475569] hover:text-[#0F172A] hover:bg-[#F8FAFC]"
          aria-label="فتح القائمة"
        >
          <i className="fa-solid fa-bars text-base" />
        </button>

        <div className="flex items-center gap-2 text-xs sm:text-sm min-w-0">
          <span className="text-[#64748B] hidden sm:inline">نوفا باي</span>
          <span className="text-[#CBD5E1] hidden sm:inline">/</span>
          <span className="font-semibold text-[#0F172A] truncate">
            {TAB_LABELS[activeTab]}
          </span>
        </div>
      </div>

      {/* Left: Network Badge + Sleek MetaMask Wallet Button */}
      <div className="flex items-center gap-2.5 shrink-0">
        {account ? (
          <>
            {isCorrectNetwork ? (
              <div className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-xs font-medium text-[#0F172A]">
                <span className="w-2 h-2 rounded-full bg-[#059669]" />
                <span>Sepolia Testnet</span>
              </div>
            ) : (
              <button
                type="button"
                onClick={switchToSepolia}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] text-xs font-semibold hover:bg-[#FEE2E2] transition-colors cursor-pointer"
              >
                <i className="fa-solid fa-triangle-exclamation text-[12px]" />
                <span>بدّل إلى Sepolia</span>
              </button>
            )}

            <div className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-xs">
              <span className="font-mono font-semibold text-[#0F172A] tabular-nums">
                {userBalanceEth} ETH
              </span>
              <span className="text-[#CBD5E1]">|</span>
              <span className="font-mono text-[#475569]">
                {shortenAddress(account)}
              </span>
            </div>

            <button
              type="button"
              onClick={disconnectWallet}
              title="قطع الاتصال"
              className="p-2 rounded-lg border border-[#E2E8F0] text-[#64748B] hover:text-[#DC2626] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
            >
              <i className="fa-solid fa-right-from-bracket text-[14px]" />
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={connectWallet}
            disabled={isConnecting}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white font-semibold text-xs transition-colors cursor-pointer disabled:opacity-60"
          >
            <i className="fa-solid fa-wallet text-[14px]" />
            <span>{isConnecting ? "جاري الربط..." : "ربط محفظة MetaMask"}</span>
          </button>
        )}

        {authUser && (
          <div className="flex items-center gap-2 pr-2 border-r border-[#E2E8F0]">
            <span className="hidden md:inline text-xs font-semibold text-[#0F172A]">
              {authUser.fullName}
            </span>
            <button
              type="button"
              onClick={logoutAccount}
              title="تسجيل الخروج"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] text-[#64748B] hover:text-[#DC2626] hover:bg-[#FEF2F2] text-xs font-medium transition-colors cursor-pointer"
            >
              <i className="fa-solid fa-arrow-right-from-bracket text-[12px]" />
              <span className="hidden sm:inline">خروج</span>
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
