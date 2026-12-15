"use client";

import { useState } from "react";
import { useSimulation } from "@/context/SimulationContext";
import { REFERRAL_BONUS_USD, formatUsd } from "@/lib/constants";

export function ReferralBox() {
  const {
    account,
    simState,
    simulateReferral,
    addToast,
    isAccountSuspended,
  } = useSimulation();
  const [copied, setCopied] = useState(false);

  const referralLink = account
    ? `https://novapay.demo/?ref=${account}`
    : "https://novapay.demo/?ref=CONNECT_WALLET";

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(referralLink);
      setCopied(true);
      addToast("info", "تم النسخ", "تم نسخ رابط الإحالة الخاص بمحفظتك.");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      addToast("warning", "تعذر النسخ", "يمكنك تحديد الرابط ونسخه يدوياً.");
    }
  };

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-lg font-bold text-[#0F172A]">نظام الإحالات</h2>
        <p className="text-xs text-[#64748B] mt-0.5">
          شارك رابط الدعوة الخاص بك واحصل على {formatUsd(REFERRAL_BONUS_USD)} مقابل كل صديق يشترك في المنصة.
        </p>
      </div>

      <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl shadow-[0_1px_3px_rgba(15,23,42,0.04)] p-6 space-y-5">
        {/* Horizontal Stats Strip (hairline dividers only) */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pb-5 border-b border-[#E2E8F0]">
          <div>
            <p className="text-xs text-[#64748B]">مكافأة الإحالة الواحدة</p>
            <p className="text-xl font-bold text-[#0F172A] mt-1 tabular-nums">
              {formatUsd(REFERRAL_BONUS_USD)}
            </p>
          </div>
          <div className="sm:border-r sm:border-[#E2E8F0] sm:pr-5">
            <p className="text-xs text-[#64748B]">عدد الإحالات المسجلة</p>
            <p className="text-xl font-bold text-[#2563EB] mt-1 tabular-nums">
              {simState.referralCount}
            </p>
          </div>
          <div className="sm:border-r sm:border-[#E2E8F0] sm:pr-5">
            <p className="text-xs text-[#64748B]">إجمالي أرباح الإحالات</p>
            <p className="text-xl font-bold text-[#059669] mt-1 tabular-nums">
              {formatUsd(simState.referralBonusesUsd)}
            </p>
          </div>
        </div>

        {/* Sleek Horizontal Referral Link Bar */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
          <div className="flex-1 flex items-center gap-2 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] px-3 py-2">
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
              className="px-3 py-1.5 rounded-md border border-[#E2E8F0] bg-[#FFFFFF] hover:bg-[#F1F5F9] text-xs font-semibold text-[#0F172A] shrink-0 cursor-pointer"
            >
              {copied ? "تم النسخ" : "نسخ الرابط"}
            </button>
          </div>

          <button
            type="button"
            onClick={simulateReferral}
            disabled={!account || isAccountSuspended}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white font-semibold text-xs transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
          >
            <i className="fa-solid fa-user-plus text-[13px]" />
            دعوة صديق عبر الرابط (+$100)
          </button>
        </div>
      </div>
    </section>
  );
}
