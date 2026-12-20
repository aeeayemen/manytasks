"use client";

import React, { useEffect, useState } from "react";

interface LogoProps {
  size?: number;
  className?: string;
}

/**
 * Institutional Swiss-grid geometric SVG mark for NovaPay (Stripe / Wise / Mercury style)
 */
export function NovaPayLogo({ size = 36, className = "" }: LogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="NovaPay Logo"
    >
      <rect width="40" height="40" rx="9" fill="#0F172A" />
      {/* Left vertical pillar */}
      <path
        d="M10.5 29V12.5C10.5 11.6716 11.1716 11 12 11H14.6C15.172 11 15.695 11.325 15.948 11.838L23.5 27.1V29H19.4L14.5 19.1V29H10.5Z"
        fill="#FFFFFF"
      />
      {/* Right forward-momentum ribbon in Royal Trust Blue */}
      <path
        d="M25.5 11H29.5V27.5C29.5 28.3284 28.8284 29 28 29H25.4C24.828 29 24.305 28.675 24.052 28.162L16.5 12.9V11H20.6L25.5 20.9V11Z"
        fill="#38BDF8"
      />
      {/* Precision diagonal bridge */}
      <path d="M14.5 11L25.5 29H21.2L10.5 11H14.5Z" fill="#2563EB" />
    </svg>
  );
}

/**
 * Official MetaMask Fox SVG in authentic brand colors
 */
export function MetaMaskLogo({ size = 20, className = "" }: LogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 318.6 318.6"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="MetaMask Official Sponsor"
    >
      <polygon
        fill="#E2761B"
        stroke="#E2761B"
        strokeLinecap="round"
        strokeLinejoin="round"
        points="274.1,35.5 174.6,109.4 193,65.8"
      />
      <polygon
        fill="#E4761B"
        stroke="#E4761B"
        strokeLinecap="round"
        strokeLinejoin="round"
        points="44.4,35.5 143.1,110.1 125.6,65.8"
      />
      <polygon
        fill="#E4761B"
        stroke="#E4761B"
        strokeLinecap="round"
        strokeLinejoin="round"
        points="238.3,206.8 211.8,247.4 268.5,263 284.8,207.7"
      />
      <polygon
        fill="#E4761B"
        stroke="#E4761B"
        strokeLinecap="round"
        strokeLinejoin="round"
        points="33.9,207.7 50.1,263 106.8,247.4 80.3,206.8"
      />
      <polygon
        fill="#E4761B"
        stroke="#E4761B"
        strokeLinecap="round"
        strokeLinejoin="round"
        points="103.6,138.2 87.8,162.1 144.1,164.6 142.1,104.1"
      />
      <polygon
        fill="#E4761B"
        stroke="#E4761B"
        strokeLinecap="round"
        strokeLinejoin="round"
        points="214.9,138.2 175.9,103.4 174.6,164.6 230.8,162.1"
      />
      <polygon
        fill="#E4761B"
        stroke="#E4761B"
        strokeLinecap="round"
        strokeLinejoin="round"
        points="106.8,247.4 140.6,230.9 111.4,208.1"
      />
      <polygon
        fill="#E4761B"
        stroke="#E4761B"
        strokeLinecap="round"
        strokeLinejoin="round"
        points="177.9,230.9 211.8,247.4 207.1,208.1"
      />
      <polygon
        fill="#D7C1B3"
        stroke="#D7C1B3"
        strokeLinecap="round"
        strokeLinejoin="round"
        points="211.8,247.4 177.9,230.9 180.6,253 180.3,262.3"
      />
      <polygon
        fill="#D7C1B3"
        stroke="#D7C1B3"
        strokeLinecap="round"
        strokeLinejoin="round"
        points="106.8,247.4 138.3,262.3 138.1,253 140.6,230.9"
      />
      <polygon
        fill="#233447"
        stroke="#233447"
        strokeLinecap="round"
        strokeLinejoin="round"
        points="138.8,193.5 110.6,185.2 130.5,176.1"
      />
      <polygon
        fill="#233447"
        stroke="#233447"
        strokeLinecap="round"
        strokeLinejoin="round"
        points="179.7,193.5 188,176.1 208,185.2"
      />
      <polygon
        fill="#CD6116"
        stroke="#CD6116"
        strokeLinecap="round"
        strokeLinejoin="round"
        points="106.8,247.4 111.6,206.8 80.3,207.7"
      />
      <polygon
        fill="#CD6116"
        stroke="#CD6116"
        strokeLinecap="round"
        strokeLinejoin="round"
        points="207,206.8 211.8,247.4 238.3,207.7"
      />
      <polygon
        fill="#CD6116"
        stroke="#CD6116"
        strokeLinecap="round"
        strokeLinejoin="round"
        points="230.8,162.1 174.6,164.6 179.8,193.5 188.1,176.1 208.1,185.2"
      />
      <polygon
        fill="#CD6116"
        stroke="#CD6116"
        strokeLinecap="round"
        strokeLinejoin="round"
        points="110.6,185.2 130.6,176.1 138.8,193.5 144.1,164.6 87.8,162.1"
      />
      <polygon
        fill="#E4751F"
        stroke="#E4751F"
        strokeLinecap="round"
        strokeLinejoin="round"
        points="87.8,162.1 111.4,208.1 110.6,185.2"
      />
      <polygon
        fill="#E4751F"
        stroke="#E4751F"
        strokeLinecap="round"
        strokeLinejoin="round"
        points="208.1,185.2 207.1,208.1 230.8,162.1"
      />
      <polygon
        fill="#E4751F"
        stroke="#E4751F"
        strokeLinecap="round"
        strokeLinejoin="round"
        points="144.1,164.6 138.8,193.5 145.4,227.6 146.9,182.7"
      />
      <polygon
        fill="#E4751F"
        stroke="#E4751F"
        strokeLinecap="round"
        strokeLinejoin="round"
        points="174.6,164.6 171.9,182.6 173.1,227.6 179.8,193.5"
      />
      <polygon
        fill="#F6851B"
        stroke="#F6851B"
        strokeLinecap="round"
        strokeLinejoin="round"
        points="179.8,193.5 173.1,227.6 177.9,230.9 207.1,208.1 208.1,185.2"
      />
      <polygon
        fill="#F6851B"
        stroke="#F6851B"
        strokeLinecap="round"
        strokeLinejoin="round"
        points="110.6,185.2 111.4,208.1 140.6,230.9 145.4,227.6 138.8,193.5"
      />
      <polygon
        fill="#C0AD9E"
        stroke="#C0AD9E"
        strokeLinecap="round"
        strokeLinejoin="round"
        points="180.3,262.3 180.6,253 178.1,250.8 140.4,250.8 138.1,253 138.3,262.3 106.8,247.4 117.8,256.4 140.1,271.9 178.4,271.9 200.8,256.4 211.8,247.4"
      />
      <polygon
        fill="#161616"
        stroke="#161616"
        strokeLinecap="round"
        strokeLinejoin="round"
        points="177.9,230.9 173.1,227.6 145.4,227.6 140.6,230.9 138.1,253 140.4,250.8 178.1,250.8 180.6,253"
      />
      <polygon
        fill="#763D16"
        stroke="#763D16"
        strokeLinecap="round"
        strokeLinejoin="round"
        points="278.3,114.2 286.8,73.4 274.1,35.5 177.9,106.9 214.9,138.2 267.2,153.5 278.8,140 273.8,136.4 281.8,129.1 275.6,124.3 283.6,118.2"
      />
      <polygon
        fill="#763D16"
        stroke="#763D16"
        strokeLinecap="round"
        strokeLinejoin="round"
        points="31.8,73.4 40.3,114.2 34.9,118.2 42.9,124.3 36.8,129.1 44.8,136.4 39.8,140 51.3,153.5 103.6,138.2 140.6,106.9 44.4,35.5"
      />
      <polygon
        fill="#F6851B"
        stroke="#F6851B"
        strokeLinecap="round"
        strokeLinejoin="round"
        points="267.2,153.5 214.9,138.2 230.8,162.1 207.1,208.1 238.3,207.7 284.8,207.7"
      />
      <polygon
        fill="#F6851B"
        stroke="#F6851B"
        strokeLinecap="round"
        strokeLinejoin="round"
        points="103.6,138.2 51.3,153.5 33.9,207.7 80.3,207.7 111.4,208.1 87.8,162.1"
      />
      <polygon
        fill="#F6851B"
        stroke="#F6851B"
        strokeLinecap="round"
        strokeLinejoin="round"
        points="174.6,164.6 177.9,106.9 193,65.8 125.6,65.8 140.6,106.9 144.1,164.6 145.3,182.8 145.4,227.6 173.1,227.6 173.3,182.8"
      />
    </svg>
  );
}

export function GlobalBrandLogo({
  brandName,
  size = 24,
}: {
  brandName: string;
  size?: number;
}) {
  const key = brandName.toLowerCase();

  if (key === "nike") {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="#111827"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="Nike"
      >
        <path d="M21 8.719L7.836 14.303C6.74 14.768 5.818 15 5.075 15c-.836 0-1.445-.295-1.819-.884-.485-.76-.273-1.982.559-3.272.494-.754 1.12-1.468 1.883-2.14-.148.334-.223.694-.223 1.078 0 .938.458 1.407 1.375 1.407.47 0 1.049-.134 1.737-.402L21 8.719z" />
      </svg>
    );
  }

  if (key === "apple") {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="#0F172A"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="Apple"
      >
        <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.96 6.33c.68-.83 1.14-1.98 1.01-3.13-.98.04-2.16.65-2.86 1.48-.63.73-1.18 1.9-1.03 3.02 1.09.08 2.2-.55 2.88-1.37z" />
      </svg>
    );
  }

  if (key === "microsoft") {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="Microsoft"
      >
        <rect x="2" y="2" width="9" height="9" fill="#F25022" />
        <rect x="13" y="2" width="9" height="9" fill="#7FBA00" />
        <rect x="2" y="13" width="9" height="9" fill="#00A4EF" />
        <rect x="13" y="13" width="9" height="9" fill="#FFB900" />
      </svg>
    );
  }

  if (key === "samsung") {
    return (
      <svg
        width={size * 1.9}
        height={size}
        viewBox="0 0 64 24"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="Samsung"
      >
        <ellipse cx="32" cy="12" rx="30" ry="10" fill="#1428A0" />
        <text
          x="32"
          y="15.5"
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize="8.5"
          fontWeight="800"
          fontFamily="sans-serif"
          letterSpacing="0.8"
        >
          SAMSUNG
        </text>
      </svg>
    );
  }

  if (key === "adidas") {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="#0F172A"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="Adidas"
      >
        <path d="M1.5 18L5 12l3.5 6H1.5zm6.5 0l5.5-9.5L17 18H8zm8.5 0l4.5-7.8L23 18h-6.5z" />
      </svg>
    );
  }

  if (key === "zara") {
    return (
      <svg
        width={size * 1.6}
        height={size}
        viewBox="0 0 48 24"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="Zara"
      >
        <text
          x="24"
          y="17"
          textAnchor="middle"
          fill="#0F172A"
          fontSize="14"
          fontWeight="700"
          fontFamily="Georgia, serif"
          letterSpacing="1.5"
        >
          ZARA
        </text>
      </svg>
    );
  }

  return (
    <span className="text-xs font-bold text-[#0F172A]">{brandName}</span>
  );
}

export function MetaMaskSponsorBadge({
  compact = false,
}: {
  compact?: boolean;
}) {
  return (
    <div
      className={`inline-flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] ${
        compact ? "px-2.5 py-1 text-[11px]" : "px-3 py-1.5 text-xs"
      }`}
    >
      <MetaMaskLogo size={compact ? 15 : 18} />
      <span className="text-[#64748B] font-medium">الراعي الرسمي:</span>
      <span className="font-bold text-[#0F172A]">MetaMask</span>
    </div>
  );
}

export function TopProgressBar({ active }: { active: boolean }) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!active) {
      queueMicrotask(() => setProgress(0));
      return;
    }
    queueMicrotask(() => setProgress(35));
    const t1 = setTimeout(() => setProgress(75), 90);
    const t2 = setTimeout(() => setProgress(95), 220);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [active]);

  if (!active && progress === 0) return null;

  return (
    <div className="fixed top-0 left-0 right-0 z-50 h-[3px] bg-transparent pointer-events-none">
      <div
        className="h-full bg-gradient-to-l from-[#2563EB] via-[#38BDF8] to-[#0F172A] transition-all duration-200 ease-out"
        style={{ width: `${progress}%` }}
      />
    </div>
  );
}

export function LoadingScreen({
  message = "جاري تجهيز لوحة التحكم...",
  fadingOut = false,
}: {
  message?: string;
  fadingOut?: boolean;
}) {
  return (
    <div
      className={`fixed inset-0 z-50 bg-[#F8FAFC] flex flex-col items-center justify-center p-6 transition-opacity duration-300 ${
        fadingOut ? "opacity-0 pointer-events-none" : "opacity-100"
      }`}
    >
      <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-2xl shadow-[0_10px_30px_rgba(15,23,42,0.07)] px-8 py-9 flex flex-col items-center gap-5 max-w-sm w-full text-center">
        <div className="relative">
          <div className="absolute inset-0 rounded-2xl bg-[#2563EB]/15 blur-md animate-pulse" />
          <NovaPayLogo size={54} className="relative" />
        </div>

        <div className="space-y-1">
          <h2 className="text-base font-bold text-[#0F172A]">
            نوفا باي • NovaPay
          </h2>
          <p className="text-xs text-[#64748B]">{message}</p>
        </div>

        <div className="w-full h-1.5 rounded-full bg-[#F1F5F9] overflow-hidden">
          <div className="h-full w-2/3 bg-gradient-to-r from-[#0F172A] via-[#2563EB] to-[#38BDF8] rounded-full animate-pulse" />
        </div>

        <div className="pt-2 border-t border-[#E2E8F0] w-full flex justify-center">
          <MetaMaskSponsorBadge compact />
        </div>
      </div>
    </div>
  );
}

export function WorkspaceSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl p-6 space-y-5">
          <div className="flex justify-between">
            <div className="h-5 w-44 rounded skeleton-shimmer" />
            <div className="h-7 w-24 rounded-lg skeleton-shimmer" />
          </div>
          <div className="h-10 w-52 rounded skeleton-shimmer" />
          <div className="h-2.5 w-full rounded-full skeleton-shimmer" />
          <div className="flex gap-3">
            <div className="h-9 w-32 rounded-lg skeleton-shimmer" />
            <div className="h-9 w-32 rounded-lg skeleton-shimmer" />
          </div>
        </div>
        <div className="lg:col-span-4 bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl p-6 space-y-4">
          <div className="h-5 w-36 rounded skeleton-shimmer" />
          <div className="h-32 w-32 mx-auto rounded-xl skeleton-shimmer" />
          <div className="h-9 w-full rounded-lg skeleton-shimmer" />
        </div>
      </div>

      <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl p-6 space-y-3">
        <div className="h-4 w-40 rounded skeleton-shimmer" />
        <div className="h-10 w-full rounded skeleton-shimmer" />
        <div className="h-10 w-full rounded skeleton-shimmer" />
      </div>
    </div>
  );
}
