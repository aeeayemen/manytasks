"use client";

import { useEffect, useState } from "react";
import { useSimulation } from "@/context/SimulationContext";
import { MOCK_ADS, formatUsd } from "@/lib/constants";

export function AdTasks() {
  const {
    account,
    simState,
    completeAd,
    addToast,
    isAccountSuspended,
  } = useSimulation();
  const [activeAdId, setActiveAdId] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number>(0);

  useEffect(() => {
    if (!activeAdId) return;

    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          const ad = MOCK_ADS.find((a) => a.id === activeAdId);
          if (ad) {
            completeAd(ad.id, ad.title);
          }
          setActiveAdId(null);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [activeAdId, completeAd]);

  const handleStartAd = (adId: string, durationSec: number) => {
    if (!account) {
      addToast(
        "warning",
        "يرجى ربط المحفظة أولاً",
        "قم بربط محفظة MetaMask لتسجيل أرباح الإعلانات في محفظتك الفرعية."
      );
      return;
    }
    if (isAccountSuspended) {
      addToast(
        "error",
        "الحساب معلق",
        "تم تعليق هذا الحساب من قبل الإدارة."
      );
      return;
    }
    if (simState.watchedAdIds.includes(adId) || activeAdId !== null) return;
    setActiveAdId(adId);
    setSecondsLeft(durationSec);
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold text-[#0F172A]">
            مهام الإعلانات اليومية
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            شاهد كل إعلان لمدة 5 ثوانٍ لإضافة $0.10 إلى رصيد محفظتك الفرعية.
          </p>
        </div>

        <div className="text-xs text-[#475569] tabular-nums">
          المكتمل:{" "}
          <strong className="text-[#0F172A]">
            {simState.watchedAdIds.length} / {MOCK_ADS.length}
          </strong>{" "}
          • الإجمالي:{" "}
          <strong className="text-[#059669]">
            {formatUsd(simState.adRewardsUsd)}
          </strong>
        </div>
      </div>

      {/* Clean Stripe/Linear Task Rows */}
      <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl shadow-[0_1px_3px_rgba(15,23,42,0.04)] divide-y divide-[#E2E8F0] overflow-hidden">
        {MOCK_ADS.map((ad) => {
          const isWatched = simState.watchedAdIds.includes(ad.id);
          const isRunning = activeAdId === ad.id;

          return (
            <div
              key={ad.id}
              className={`px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                isRunning ? "bg-[#EFF6FF]/60" : "hover:bg-[#F8FAFC]"
              }`}
            >
              {/* Brand Monogram Avatar + Title */}
              <div className="flex items-center gap-3.5 min-w-0">
                <div
                  className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border ${
                    isWatched
                      ? "bg-[#ECFDF5] border-[#A7F3D0] text-[#059669]"
                      : "bg-[#F8FAFC] border-[#E2E8F0] text-[#475569]"
                  }`}
                >
                  <i className={`${ad.iconClass} text-[15px]`} />
                </div>

                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#0F172A] truncate">
                    {ad.title}
                  </p>
                  <p className="text-xs text-[#64748B] truncate">
                    {ad.advertiser} • {ad.category}
                  </p>
                </div>
              </div>

              {/* Duration + Reward + Action */}
              <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0 pr-12 sm:pr-0">
                <span className="text-xs text-[#64748B] flex items-center gap-1.5 tabular-nums">
                  <i className="fa-regular fa-clock text-[13px]" />
                  {ad.durationSec} ثوانٍ
                </span>

                <span className="text-xs font-bold text-[#059669] tabular-nums min-w-[48px] text-left">
                  +{formatUsd(ad.rewardUsd)}
                </span>

                {isWatched ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#ECFDF5] text-[#059669] text-xs font-semibold min-w-[108px] justify-center">
                    <i className="fa-solid fa-check text-[12px]" />
                    مكتمل
                  </span>
                ) : isRunning ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EFF6FF] text-[#2563EB] border border-[#BFDBFE] text-xs font-semibold tabular-nums min-w-[108px] justify-center">
                    <i className="fa-solid fa-spinner animate-spin text-[12px]" />
                    {secondsLeft} ثوانٍ...
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={activeAdId !== null || isAccountSuspended}
                    onClick={() => handleStartAd(ad.id, ad.durationSec)}
                    className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] hover:bg-[#F8FAFC] hover:border-[#CBD5E1] text-[#0F172A] text-xs font-semibold transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed min-w-[108px]"
                  >
                    مشاهدة الإعلان
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
