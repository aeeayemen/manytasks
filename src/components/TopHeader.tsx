"use client";

import { useSimulation } from "@/context/SimulationContext";
import { usePreferences } from "@/context/PreferencesContext";
import { formatUsd, shortenAddress } from "@/lib/constants";
import { DashboardTab } from "@/components/Sidebar";
import { MetaMaskSponsorBadge } from "@/components/BrandAssets";

interface TopHeaderProps {
  activeTab: DashboardTab;
  onOpenMobileMenu: () => void;
}

export function TopHeader({ activeTab, onOpenMobileMenu }: TopHeaderProps) {
  const {
    account,
    authUser,
    simState,
    networkMode,
    networkMeta,
    logoutAccount,
  } = useSimulation();
  const {
    t,
    dir,
    toggleLang,
    theme,
    toggleTheme,
    startTour,
  } = usePreferences();

  const tabLabels: Record<DashboardTab, string> = {
    overview: t.nav.overview,
    ads: t.nav.ads,
    packages: t.nav.packages,
    referrals: t.nav.referrals,
  };

  const activeAddress = authUser?.walletAddress || account;

  return (
    <header className="sticky top-0 z-20 h-16 bg-[#FFFFFF] border-b border-[#E2E8F0] px-4 sm:px-6 flex items-center justify-between gap-2">
      {/* Start: Mobile Menu + Breadcrumb + Official Sponsor */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 rounded-lg border border-[#E2E8F0] text-[#475569] hover:text-[#0F172A] hover:bg-[#F8FAFC]"
          aria-label="Menu"
        >
          <i className="fa-solid fa-bars text-base" />
        </button>

        <div className="flex items-center gap-2 text-xs sm:text-sm min-w-0">
          <span className="text-[#64748B] hidden sm:inline">
            {t.brand.name}
          </span>
          <span className="text-[#CBD5E1] hidden sm:inline">/</span>
          <span className="font-semibold text-[#0F172A] truncate">
            {tabLabels[activeTab]}
          </span>
        </div>

        <div className="hidden xl:block">
          <MetaMaskSponsorBadge compact />
        </div>
      </div>

      {/* End: Tour(?), Theme, Lang, Network, Balance, Logout */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        {/* Guided Tour Restart Button (?) */}
        <button
          type="button"
          onClick={startTour}
          title={t.header.tour}
          className="p-2 rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] hover:bg-[#F8FAFC] text-[#475569] hover:text-[#2563EB] text-xs font-bold cursor-pointer transition-colors"
        >
          <i className="fa-regular fa-circle-question text-[14px]" />
        </button>

        {/* Dark / Light Theme Toggle */}
        <button
          type="button"
          onClick={toggleTheme}
          title={t.header.toggleTheme}
          className="p-2 rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] hover:bg-[#F8FAFC] text-[#475569] hover:text-[#0F172A] text-xs cursor-pointer transition-colors"
        >
          <i
            className={`fa-solid ${
              theme === "dark" ? "fa-sun text-amber-400" : "fa-moon"
            } text-[14px]`}
          />
        </button>

        {/* AR / EN Language Toggle */}
        <button
          type="button"
          onClick={toggleLang}
          className="px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] hover:bg-[#F8FAFC] text-[#0F172A] text-xs font-bold cursor-pointer transition-colors"
        >
          {t.header.toggleLang}
        </button>

        {/* Network Pill */}
        <div
          className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium ${
            networkMode === "mainnet"
              ? "bg-[#FEF3C7] border-[#FDE68A] text-[#92400E]"
              : "bg-[#F8FAFC] border-[#E2E8F0] text-[#0F172A]"
          }`}
        >
          <span
            className={`w-2 h-2 rounded-full ${
              networkMode === "mainnet" ? "bg-[#D97706]" : "bg-[#059669]"
            }`}
          />
          <span className="hidden lg:inline">{networkMeta.chainName}</span>
        </div>

        {/* Balance + Address */}
        <div className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-xs">
          <span className="font-bold text-[#059669] tabular-nums">
            {formatUsd(simState.internalBalanceUsd)}
          </span>
          {activeAddress && (
            <>
              <span className="text-[#CBD5E1] hidden sm:inline">|</span>
              <span className="font-mono text-[#475569] hidden sm:inline">
                {shortenAddress(activeAddress)}
              </span>
            </>
          )}
        </div>

        {/* Logout */}
        {authUser && (
          <div
            className={`flex items-center gap-2 ${
              dir === "rtl"
                ? "pr-2 border-r border-[#E2E8F0]"
                : "pl-2 border-l border-[#E2E8F0]"
            }`}
          >
            <button
              type="button"
              onClick={logoutAccount}
              title={t.header.logout}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] text-[#64748B] hover:text-[#DC2626] hover:bg-[#FEF2F2] text-xs font-medium transition-colors cursor-pointer"
            >
              <i className="fa-solid fa-arrow-right-from-bracket text-[12px]" />
              <span className="hidden sm:inline">{t.header.logout}</span>
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
