"use client";

import { useState } from "react";
import { DashboardTab, Sidebar } from "@/components/Sidebar";
import { TopHeader } from "@/components/TopHeader";
import { WalletConnect } from "@/components/WalletConnect";
import { AdTasks } from "@/components/AdTasks";
import { Packages } from "@/components/Packages";
import { ReferralBox } from "@/components/ReferralBox";
import { ActivityHistory } from "@/components/ActivityHistory";

export function DashboardApp() {
  const [activeTab, setActiveTab] = useState<DashboardTab>("overview");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex">
      {/* Fixed Right Sidebar */}
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      {/* Main Content Area (offset for 240px fixed right sidebar on lg+) */}
      <div className="flex-1 lg:mr-[240px] flex flex-col min-w-0">
        <TopHeader
          activeTab={activeTab}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-7 space-y-7">
          {activeTab === "overview" && (
            <>
              <WalletConnect onNavigateTab={setActiveTab} />
              <ReferralBox />
              <ActivityHistory />
            </>
          )}

          {activeTab === "ads" && <AdTasks />}

          {activeTab === "packages" && <Packages />}

          {activeTab === "referrals" && <ReferralBox />}
        </main>
      </div>
    </div>
  );
}
