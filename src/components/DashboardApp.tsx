"use client";

import { useState, useTransition } from "react";
import { DashboardTab, Sidebar } from "@/components/Sidebar";
import { TopHeader } from "@/components/TopHeader";
import { WalletConnect } from "@/components/WalletConnect";
import { AdTasks } from "@/components/AdTasks";
import { Packages } from "@/components/Packages";
import { ReferralBox } from "@/components/ReferralBox";
import { ActivityHistory } from "@/components/ActivityHistory";
import { SidebarAds } from "@/components/SidebarAds";
import { OnboardingTour } from "@/components/OnboardingTour";
import { usePreferences } from "@/context/PreferencesContext";
import {
  MetaMaskSponsorBadge,
  NovaPayLogo,
  TopProgressBar,
  WorkspaceSkeleton,
} from "@/components/BrandAssets";

export function DashboardApp() {
  const [activeTab, setActiveTab] = useState<DashboardTab>("overview");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [isSwitchingTab, setIsSwitchingTab] = useState(false);
  const { dir, t } = usePreferences();

  const handleSelectTab = (tab: DashboardTab) => {
    if (tab === activeTab) return;
    setIsSwitchingTab(true);
    startTransition(() => {
      setActiveTab(tab);
      setTimeout(() => setIsSwitchingTab(false), 180);
    });
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex">
      <TopProgressBar active={isPending || isSwitchingTab} />

      {/* Fixed Sidebar (Right in RTL, Left in LTR) */}
      <Sidebar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      {/* Main Content Area */}
      <div
        className={`flex-1 ${
          dir === "rtl" ? "lg:mr-[240px]" : "lg:ml-[240px]"
        } flex flex-col min-w-0`}
      >
        <TopHeader
          activeTab={activeTab}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-7">
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            {/* Primary Workspace Column */}
            <div className="xl:col-span-9 space-y-7 min-w-0">
              {isPending || isSwitchingTab ? (
                <WorkspaceSkeleton />
              ) : (
                <>
                  {activeTab === "overview" && (
                    <>
                      <WalletConnect onNavigateTab={handleSelectTab} />
                      <ReferralBox />
                      <ActivityHistory />
                    </>
                  )}

                  {activeTab === "ads" && <AdTasks />}

                  {activeTab === "packages" && <Packages />}

                  {activeTab === "referrals" && <ReferralBox />}
                </>
              )}
            </div>

            {/* Responsive Global Brand Ads Column */}
            <div className="xl:col-span-3">
              <SidebarAds />
            </div>
          </div>
        </main>

        {/* Institutional Footer */}
        <footer className="border-t border-[#E2E8F0] bg-[#FFFFFF] px-4 sm:px-6 lg:px-8 py-4 mt-auto">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <NovaPayLogo size={26} />
              <span className="text-xs font-semibold text-[#0F172A]">
                {t.brand.name} • {t.brand.english}
              </span>
              <span className="text-xs text-[#94A3B8]">|</span>
              <span className="text-xs text-[#64748B]">{t.brand.tagline}</span>
            </div>

            <MetaMaskSponsorBadge compact />
          </div>
        </footer>
      </div>

      {/* Interactive Onboarding Tour */}
      <OnboardingTour />
    </div>
  );
}
