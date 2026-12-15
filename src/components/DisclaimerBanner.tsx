"use client";

import { DISCLAIMER_TEXT } from "@/lib/constants";

interface DisclaimerBannerProps {
  position: "top" | "bottom";
}

export function DisclaimerBanner({ position }: DisclaimerBannerProps) {
  return (
    <div
      role="banner"
      className={`w-full bg-amber-500/15 border-amber-500/40 text-amber-200 px-4 py-2.5 text-center text-xs sm:text-sm font-semibold backdrop-blur-md ${
        position === "top" ? "border-b" : "border-t mt-auto"
      }`}
    >
      <div className="max-w-7xl mx-auto flex items-center justify-center gap-2.5 flex-wrap">
        <i className="fa-solid fa-triangle-exclamation text-amber-400 text-base shrink-0" />
        <span>{DISCLAIMER_TEXT}</span>
      </div>
    </div>
  );
}
