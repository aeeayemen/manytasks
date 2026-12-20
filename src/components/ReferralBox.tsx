"use client";

import { useState } from "react";
import { useSimulation } from "@/context/SimulationContext";
import { usePreferences } from "@/context/PreferencesContext";
import { REFERRAL_BONUS_USD, formatUsd } from "@/lib/constants";

export function ReferralBox() {
  const { account, authUser, simState, addToast } = useSimulation();
  const { t } = usePreferences();
  const [copied, setCopied] = useState(false);

  const refIdentifier = authUser?.subWalletId || account;
  const referralLink = refIdentifier
    ? `${typeof window !== "undefined" ? window.location.origin : "https://novapay.demo"}/?ref=${refIdentifier}`
    : "https://novapay.demo/?ref=LOGIN_FIRST";

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(referralLink);
      setCopied(true);
      addToast("info", t.referrals.copiedLink, t.referrals.copyLink);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      addToast("warning", "تعذر النسخ", "يمكنك تحديد الرابط ونسخه يدوياً.");
    }
  };

  return (
    <section data-tour="referrals" className="space-y-4">
      <div>
        <h2 className="text-lg font-bold text-[#0F172A]">{t.referrals.title}</h2>
        <p className="text-xs text-[#64748B] mt-0.5">
          {t.referrals.subtitle}
        </p>
      </div>

      <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl shadow-[0_1px_3px_rgba(15,23,42,0.04)] p-6 space-y-5">
        {/* Horizontal Stats Strip (hairline dividers only) */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pb-5 border-b border-[#E2E8F0]">
          <div>
            <p className="text-xs text-[#64748B]">{t.referrals.perReferral}</p>
            <p className="text-xl font-bold text-[#0F172A] mt-1 tabular-nums">
              {formatUsd(REFERRAL_BONUS_USD)}
            </p>
          </div>
          <div className="sm:border-s sm:border-[#E2E8F0] sm:ps-5">
            <p className="text-xs text-[#64748B]">{t.referrals.count}</p>
            <p className="text-xl font-bold text-[#2563EB] mt-1 tabular-nums">
              {simState.referralCount}
            </p>
          </div>
          <div className="sm:border-s sm:border-[#E2E8F0] sm:ps-5">
            <p className="text-xs text-[#64748B]">{t.referrals.totalEarned}</p>
            <p className="text-xl font-bold text-[#059669] mt-1 tabular-nums">
              {formatUsd(simState.referralBonusesUsd)}
            </p>
          </div>
        </div>

        {/* Sleek Horizontal Referral Link Bar */}
        <div className="flex items-center gap-2 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] px-3 py-2">
          <i className="fa-solid fa-link text-[#64748B] text-[14px] shrink-0" />
          <input
            type="text"
            readOnly
            dir="ltr"
            value={referralLink}
            className="w-full bg-transparent text-xs font-mono text-[#0F172A] focus:outline-none"
          />
          <button
            type="button"
            onClick={handleCopy}
            className="px-3.5 py-1.5 rounded-md bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-semibold shrink-0 cursor-pointer transition-colors"
          >
            {copied ? t.referrals.copiedLink : t.referrals.copyLink}
          </button>
        </div>
      </div>
    </section>
  );
}
