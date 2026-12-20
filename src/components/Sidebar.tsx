"use client";

import { useSimulation } from "@/context/SimulationContext";
import { usePreferences } from "@/context/PreferencesContext";
import { formatUsd } from "@/lib/constants";
import { MetaMaskSponsorBadge, NovaPayLogo } from "@/components/BrandAssets";

export type DashboardTab = "overview" | "ads" | "packages" | "referrals";

interface SidebarProps {
  activeTab: DashboardTab;
  onSelectTab: (tab: DashboardTab) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  activeTab,
  onSelectTab,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const { ethUsdRate, simState, dailyAds } = useSimulation();
  const { t, dir } = usePreferences();

  const remainingAds = Math.max(
    0,
    dailyAds.length - simState.watchedAdIds.length
  );

  const navItems: {
    id: DashboardTab;
    label: string;
    icon: string;
    badge?: number;
    tourAttr?: string;
  }[] = [
    {
      id: "overview",
      label: t.nav.overview,
      icon: "fa-solid fa-house",
    },
    {
      id: "ads",
      label: t.nav.ads,
      icon: "fa-solid fa-rectangle-ad",
      badge: remainingAds > 0 ? remainingAds : undefined,
      tourAttr: "packages-tasks",
    },
    {
      id: "packages",
      label: t.nav.packages,
      icon: "fa-solid fa-layer-group",
    },
    {
      id: "referrals",
      label: t.nav.referrals,
      icon: "fa-solid fa-users",
    },
  ];

  const borderSide =
    dir === "rtl" ? "border-l border-[#E2E8F0]" : "border-r border-[#E2E8F0]";
  const fixedSide = dir === "rtl" ? "right-0" : "left-0";

  const sidebarContent = (
    <aside
      className={`w-[240px] h-full bg-[#FFFFFF] ${borderSide} flex flex-col justify-between select-none`}
    >
      <div>
        {/* Minimalist Brand Mark */}
        <div className="h-16 px-5 border-b border-[#E2E8F0] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <NovaPayLogo size={34} />
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-bold text-[#0F172A]">
                  {t.brand.name}
                </span>
                <span className="text-[10px] font-mono font-semibold text-[#64748B]">
                  {t.brand.english}
                </span>
              </div>
              <p className="text-[10px] text-[#64748B]">{t.brand.tagline}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden text-[#64748B] hover:text-[#0F172A] p-1"
            aria-label="Close menu"
          >
            <i className="fa-solid fa-xmark text-base" />
          </button>
        </div>

        {/* Navigation Menu */}
        <nav className="p-3 space-y-1">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                data-tour={item.tourAttr}
                onClick={() => {
                  onSelectTab(item.id);
                  onCloseMobile();
                }}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-[13px] font-medium transition-colors cursor-pointer ${
                  isActive
                    ? "bg-[#EFF6FF] text-[#2563EB] font-semibold"
                    : "text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]"
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <i
                    className={`${item.icon} w-4 text-center text-[15px] ${
                      isActive ? "text-[#2563EB]" : "text-[#64748B]"
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </span>

                {item.badge !== undefined && (
                  <span
                    className={`text-[11px] font-semibold px-1.5 py-0.5 rounded-md tabular-nums ${
                      isActive
                        ? "bg-[#2563EB] text-white"
                        : "bg-[#F1F5F9] text-[#475569]"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Live Market Rate & Official Sponsor */}
      <div className="p-4 border-t border-[#E2E8F0] space-y-2.5">
        <div>
          <p className="text-[11px] font-medium text-[#64748B] mb-1.5">
            {t.nav.exchangeRate}
          </p>
          <div className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#059669] shrink-0" />
              <span className="text-xs font-semibold text-[#0F172A] tabular-nums">
                1 ETH = {formatUsd(ethUsdRate)}
              </span>
            </div>
            <i className="fa-brands fa-ethereum text-[#64748B] text-[13px]" />
          </div>
        </div>
        <div className="flex justify-center">
          <MetaMaskSponsorBadge compact />
        </div>
      </div>
    </aside>
  );

  return (
    <>
      <div className={`hidden lg:block fixed top-0 ${fixedSide} bottom-0 z-30`}>
        {sidebarContent}
      </div>

      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="relative z-10 h-full">{sidebarContent}</div>
          <div
            className="flex-1 bg-[#0F172A]/40 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
        </div>
      )}
    </>
  );
}
