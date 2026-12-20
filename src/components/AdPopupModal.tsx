"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { BrandCampaign } from "@/lib/brandAds";
import { GlobalBrandLogo } from "@/components/BrandAssets";
import { usePreferences } from "@/context/PreferencesContext";

interface AdPopupModalProps {
  campaign: BrandCampaign | null;
  onClose: () => void;
}

export function AdPopupModal({ campaign, onClose }: AdPopupModalProps) {
  const { t, lang } = usePreferences();
  const [countdown, setCountdown] = useState(3);

  useEffect(() => {
    if (!campaign) return;
    queueMicrotask(() => setCountdown(3));

    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [campaign]);

  if (!campaign) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-[#0F172A]/55 backdrop-blur-[2px] flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md bg-[#FFFFFF] border border-[#E2E8F0] rounded-2xl shadow-[0_20px_50px_rgba(15,23,42,0.2)] overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Top Bar */}
        <div className="px-5 py-3 border-b border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <GlobalBrandLogo brandName={campaign.brandName} size={22} />
            <span className="text-xs font-bold text-[#0F172A]">
              {campaign.brandName}
            </span>
            <span className="text-[10px] px-2 py-0.5 rounded bg-[#EFF6FF] text-[#2563EB] font-semibold">
              {t.ads.sponsored}
            </span>
          </div>

          <button
            type="button"
            disabled={countdown > 0}
            onClick={onClose}
            className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
              countdown > 0
                ? "bg-[#F1F5F9] text-[#94A3B8] cursor-not-allowed"
                : "bg-[#FFFFFF] border border-[#E2E8F0] text-[#0F172A] hover:bg-[#F1F5F9] cursor-pointer"
            }`}
          >
            {countdown > 0
              ? lang === "en"
                ? `Close (${countdown})`
                : `إغلاق (${countdown})`
              : lang === "en"
              ? "Close Ad"
              : "إغلاق الإعلان"}
          </button>
        </div>

        {/* High-res Campaign Image */}
        <div className="relative h-52 w-full bg-[#F1F5F9]">
          <Image
            src={campaign.imageUrl}
            alt={campaign.headline}
            fill
            className="object-cover"
          />
        </div>

        {/* Copy & CTA */}
        <div className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#2563EB]">
              {campaign.tagline}
            </span>
            <span className="text-[11px] text-[#059669] font-semibold">
              <i className="fa-solid fa-circle-check me-1" />
              {lang === "en" ? "Task reward credited" : "تم احتساب مكافأة المهمة"}
            </span>
          </div>

          <h3 className="text-base font-bold text-[#0F172A] leading-snug">
            {campaign.headline}
          </h3>
          <p className="text-xs text-[#475569] leading-relaxed">
            {campaign.description}
          </p>

          <div className="pt-2 flex items-center gap-2.5">
            <a
              href={campaign.ctaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 py-2.5 px-4 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-semibold text-center transition-colors"
            >
              {campaign.ctaText}
            </a>
            <button
              type="button"
              disabled={countdown > 0}
              onClick={onClose}
              className="py-2.5 px-4 rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] hover:bg-[#F8FAFC] text-[#475569] text-xs font-semibold disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              {lang === "en" ? "Continue" : "متابعة"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
