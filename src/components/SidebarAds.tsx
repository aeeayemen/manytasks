"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { getGlobalBrandAds } from "@/lib/brandAds";
import { GlobalBrandLogo } from "@/components/BrandAssets";
import { usePreferences } from "@/context/PreferencesContext";

export function SidebarAds() {
  const { t, lang } = usePreferences();
  const [activeIndex, setActiveIndex] = useState(0);
  const brandAds = getGlobalBrandAds(lang);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % brandAds.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [brandAds.length]);

  const currentAd = brandAds[activeIndex];
  const secondaryAd = brandAds[(activeIndex + 2) % brandAds.length];

  return (
    <aside className="space-y-4">
      {/* Primary Auto-Rotating Global Brand Ad */}
      <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden transition-all">
        <div className="px-4 py-2.5 border-b border-[#E2E8F0] flex items-center justify-between bg-[#F8FAFC]">
          <div className="flex items-center gap-2">
            <GlobalBrandLogo brandName={currentAd.brandName} size={22} />
            <span className="text-xs font-bold text-[#0F172A]">
              {currentAd.brandName}
            </span>
          </div>
          <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-[#F1F5F9] text-[#64748B]">
            {t.ads.sponsored}
          </span>
        </div>

        <div className="relative h-40 w-full bg-[#F1F5F9]">
          <Image
            src={currentAd.imageUrl}
            alt={currentAd.headline}
            fill
            className="object-cover"
          />
        </div>

        <div className="p-4 space-y-2.5">
          <p className="text-[11px] font-semibold text-[#2563EB]">
            {currentAd.tagline}
          </p>
          <h3 className="text-sm font-bold text-[#0F172A] leading-snug">
            {currentAd.headline}
          </h3>
          <p className="text-xs text-[#64748B] leading-relaxed">
            {currentAd.description}
          </p>

          <div className="pt-2 flex items-center justify-between gap-2">
            <a
              href={currentAd.ctaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-semibold transition-colors"
            >
              <span>{currentAd.ctaText}</span>
              <i className="fa-solid fa-arrow-up-left-from-square text-[11px]" />
            </a>

            {/* Carousel Dots */}
            <div className="flex items-center gap-1">
              {brandAds.map((ad, idx) => (
                <button
                  key={ad.id}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={`عرض إعلان ${ad.brandName}`}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${
                    idx === activeIndex
                      ? "w-4 bg-[#2563EB]"
                      : "w-1.5 bg-[#CBD5E1] hover:bg-[#94A3B8]"
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Secondary Compact Brand Card (Desktop Sidebar) */}
      <div className="hidden xl:block bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
        <div className="px-4 py-2 border-b border-[#E2E8F0] flex items-center justify-between bg-[#F8FAFC]">
          <div className="flex items-center gap-2">
            <GlobalBrandLogo brandName={secondaryAd.brandName} size={18} />
            <span className="text-xs font-bold text-[#0F172A]">
              {secondaryAd.brandName}
            </span>
          </div>
          <span className="text-[10px] text-[#64748B]">Sponsored</span>
        </div>

        <div className="p-3.5 flex items-center gap-3">
          <div className="relative w-16 h-16 rounded-lg overflow-hidden bg-[#F1F5F9] shrink-0">
            <Image
              src={secondaryAd.imageUrl}
              alt={secondaryAd.headline}
              fill
              className="object-cover"
            />
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <p className="text-xs font-bold text-[#0F172A] line-clamp-2 leading-snug">
              {secondaryAd.headline}
            </p>
            <a
              href={secondaryAd.ctaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block text-[11px] font-semibold text-[#2563EB] hover:underline"
            >
              {secondaryAd.ctaText}
            </a>
          </div>
        </div>
      </div>
    </aside>
  );
}
