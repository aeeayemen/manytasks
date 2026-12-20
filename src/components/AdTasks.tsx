"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useSimulation } from "@/context/SimulationContext";
import { usePreferences } from "@/context/PreferencesContext";
import { formatUsd, getMockAds } from "@/lib/constants";
import { BrandCampaign, getGlobalBrandAds } from "@/lib/brandAds";
import { AdPopupModal } from "@/components/AdPopupModal";

export function AdTasks() {
  const {
    account,
    authUser,
    simState,
    dailyAds,
    activeSubscription,
    completeAd,
    addToast,
    isAccountSuspended,
  } = useSimulation();
  const { t, lang } = usePreferences();
  const [activeAdId, setActiveAdId] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const [popupCampaign, setPopupCampaign] = useState<BrandCampaign | null>(
    null
  );

  useEffect(() => {
    if (!activeAdId) return;

    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          const adIndex = dailyAds.findIndex((a) => a.id === activeAdId);
          const ad = adIndex >= 0 ? dailyAds[adIndex] : undefined;
          if (ad) {
            completeAd(ad.id, ad.title);
            const brandAds = getGlobalBrandAds(lang);
            const brandAd = brandAds[adIndex % brandAds.length];
            setPopupCampaign(brandAd);
          }
          setActiveAdId(null);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [activeAdId, completeAd, dailyAds, lang]);

  const handleStartAd = (adId: string, durationSec: number) => {
    if (!account && !authUser) {
      addToast(
        "warning",
        "يرجى تسجيل الدخول أولاً",
        "قم بتسجيل الدخول لتسجيل أرباح الإعلانات في محفظتك الاشتراك."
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
    <section className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-lg font-bold text-[#0F172A]">
              {t.ads.title}
            </h2>
            {activeSubscription && (
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#2563EB] border border-[#BFDBFE]">
                {activeSubscription.packageName}
              </span>
            )}
          </div>
          <p className="text-xs text-[#64748B] mt-1">
            {activeSubscription
              ? `${activeSubscription.packageName} (${formatUsd(activeSubscription.weeklyPromiseUsd)} / ${t.packages.week})`
              : t.ads.subtitleDefault}
          </p>
        </div>

        <div className="text-xs text-[#475569] tabular-nums shrink-0">
          {t.ads.completed}{" "}
          <strong className="text-[#0F172A]">
            {simState.watchedAdIds.length} / {dailyAds.length}
          </strong>{" "}
          • {t.ads.total}{" "}
          <strong className="text-[#059669]">
            {formatUsd(simState.adRewardsUsd)}
          </strong>
        </div>
      </div>

      {/* Rich Realistic Ad Task Cards */}
      <div className="grid grid-cols-1 gap-4">
        {dailyAds.map((rawAd, idx) => {
          const enTemplates = getMockAds("en");
          const localized =
            lang === "en"
              ? enTemplates.find((m) => m.id === rawAd.id) ||
                enTemplates[idx % enTemplates.length]
              : null;
          const ad = localized
            ? {
                ...rawAd,
                title: localized.title,
                description: localized.description,
                highlights: localized.highlights,
                category: localized.category,
                advertiser: localized.advertiser,
              }
            : rawAd;
          const isWatched = simState.watchedAdIds.includes(ad.id);
          const isRunning = activeAdId === ad.id;

          return (
            <article
              key={ad.id}
              className={`bg-[#FFFFFF] border rounded-xl shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden transition-all ${
                isRunning
                  ? "border-[#2563EB] ring-2 ring-[#2563EB]/15"
                  : "border-[#E2E8F0] hover:border-[#CBD5E1]"
              }`}
            >
              <div className="flex flex-col md:flex-row">
                {/* High-Quality Campaign Image */}
                <div className="relative w-full md:w-56 h-44 md:h-auto bg-[#F1F5F9] shrink-0">
                  {ad.imageUrl ? (
                    <Image
                      src={ad.imageUrl}
                      alt={ad.title}
                      fill
                      className="object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[#64748B]">
                      <i className={`${ad.iconClass} text-2xl`} />
                    </div>
                  )}
                  <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded bg-[#0F172A]/80 text-white text-[10px] font-medium">
                    {ad.category}
                  </span>
                </div>

                {/* Rich Copy & Bullet Points */}
                <div className="flex-1 p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="text-xs font-semibold text-[#2563EB]">
                        {ad.advertiser}
                      </span>
                      <span className="text-xs font-bold text-[#059669] bg-[#ECFDF5] border border-[#A7F3D0] px-2.5 py-0.5 rounded-md tabular-nums">
                        +{formatUsd(ad.rewardUsd)}
                      </span>
                    </div>

                    <h3 className="text-sm sm:text-base font-bold text-[#0F172A] leading-snug">
                      {ad.title}
                    </h3>

                    {ad.description && (
                      <p className="text-xs text-[#475569] leading-relaxed">
                        {ad.description}
                      </p>
                    )}

                    {ad.highlights && ad.highlights.length > 0 && (
                      <ul className="pt-1 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        {ad.highlights.map((item, i) => (
                          <li
                            key={i}
                            className="flex items-center gap-1.5 text-[11px] text-[#475569]"
                          >
                            <i className="fa-solid fa-check text-[#059669] text-[10px]" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {/* Footer Actions */}
                  <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-between gap-3">
                    <span className="text-xs text-[#64748B] flex items-center gap-1.5 tabular-nums">
                      <i className="fa-regular fa-clock text-[13px]" />
                      {t.ads.durationLabel} {ad.durationSec} {t.ads.seconds}
                    </span>

                    {isWatched ? (
                      <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#ECFDF5] text-[#059669] text-xs font-semibold">
                        <i className="fa-solid fa-circle-check text-[13px]" />
                        {t.ads.watchedDone}
                      </span>
                    ) : isRunning ? (
                      <span className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#EFF6FF] text-[#2563EB] border border-[#BFDBFE] text-xs font-semibold tabular-nums">
                        <i className="fa-solid fa-spinner animate-spin text-[13px]" />
                        {t.ads.verifying} ({secondsLeft}s)...
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={activeAdId !== null || isAccountSuspended}
                        onClick={() => handleStartAd(ad.id, ad.durationSec)}
                        className="px-4 py-2 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        {t.ads.watchBtn} ({ad.durationSec}s)
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Sponsored Brand Popup Modal after completing a task */}
      <AdPopupModal
        campaign={popupCampaign}
        onClose={() => setPopupCampaign(null)}
      />
    </section>
  );
}
