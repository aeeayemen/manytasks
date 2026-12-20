"use client";

import { useState } from "react";
import { formatUsd } from "@/lib/constants";
import { usePreferences } from "@/context/PreferencesContext";

type TrapScenarioId = "unfreeze" | "upgrade" | "referral";

interface WithdrawalTrapModalProps {
  open: boolean;
  balanceUsd: number;
  referralLink: string;
  onClose: () => void;
  onCopyReferral?: () => void;
}

export function WithdrawalTrapModal({
  open,
  balanceUsd,
  referralLink,
  onClose,
  onCopyReferral,
}: WithdrawalTrapModalProps) {
  const [scenario, setScenario] = useState<TrapScenarioId>("unfreeze");
  const { t } = usePreferences();

  if (!open) return null;

  const formattedBalance = formatUsd(balanceUsd);
  const tenPercentFee = formatUsd(
    Math.max(50, Number((balanceUsd * 0.1).toFixed(2)))
  );

  const scenarios: Record<
    TrapScenarioId,
    {
      label: string;
      icon: string;
      badge: string;
      title: string;
      body: string;
      ctaText: string;
    }
  > = {
    unfreeze: {
      label: t.trapModal.tabUnfreeze,
      icon: "fa-solid fa-shield-exclamation",
      badge: t.trapModal.unfreezeBadge,
      title: t.trapModal.unfreezeTitle,
      body: t.trapModal.unfreezeBody
        .replace("{{balance}}", formattedBalance)
        .replace("{{fee}}", tenPercentFee),
      ctaText: t.trapModal.unfreezeCta,
    },
    upgrade: {
      label: t.trapModal.tabUpgrade,
      icon: "fa-solid fa-crown",
      badge: t.trapModal.upgradeBadge,
      title: t.trapModal.upgradeTitle,
      body: t.trapModal.upgradeBody.replace("{{balance}}", formattedBalance),
      ctaText: t.trapModal.upgradeCta,
    },
    referral: {
      label: t.trapModal.tabReferral,
      icon: "fa-solid fa-users",
      badge: t.trapModal.referralBadge,
      title: t.trapModal.referralTitle,
      body: t.trapModal.referralBody,
      ctaText: t.trapModal.referralCta,
    },
  };

  const active = scenarios[scenario];

  const handleClose = () => {
    onClose();
  };

  const handlePrimaryCta = async () => {
    if (scenario === "referral") {
      try {
        await navigator.clipboard.writeText(referralLink);
        onCopyReferral?.();
      } catch {
        // Ignore clipboard failure
      }
    }
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-[#0F172A]/60 backdrop-blur-[2px] flex items-center justify-center p-4"
    >
      <div className="w-full max-w-lg bg-[#FFFFFF] border border-[#E2E8F0] rounded-2xl shadow-[0_24px_60px_rgba(15,23,42,0.22)] overflow-hidden">
        {/* Institutional Header */}
        <div className="px-6 py-4 border-b border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-md text-[11px] font-bold border bg-[#FEF3C7] border-[#FDE68A] text-[#D97706]">
              {active.badge}
            </span>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="text-[#64748B] hover:text-[#0F172A] p-1 cursor-pointer"
            aria-label={t.trapModal.closeReveal}
          >
            <i className="fa-solid fa-xmark text-base" />
          </button>
        </div>

        {/* Scenario Switcher */}
        <div className="px-6 pt-4">
          <div className="grid grid-cols-3 gap-1 bg-[#F1F5F9] p-1 rounded-lg">
            {(Object.keys(scenarios) as TrapScenarioId[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setScenario(key)}
                className={`py-1.5 px-2 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                  scenario === key
                    ? "bg-[#FFFFFF] text-[#0F172A] shadow-sm"
                    : "text-[#64748B] hover:text-[#0F172A]"
                }`}
              >
                {scenarios[key].label}
              </button>
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-[#FEF3C7] border border-[#FDE68A] text-[#D97706] flex items-center justify-center shrink-0">
              <i
                className={`fa-solid ${
                  scenario === "unfreeze"
                    ? "fa-triangle-exclamation"
                    : scenario === "upgrade"
                    ? "fa-crown"
                    : "fa-users"
                } text-lg`}
              />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-base font-bold text-[#0F172A] leading-snug">
                {active.title}
              </h3>
              <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
                {active.body}
              </p>
            </div>
          </div>

          <div className="rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] px-4 py-3 flex items-center justify-between text-xs">
            <span className="text-[#64748B]">{t.trapModal.pendingAmount}</span>
            <span className="font-bold text-[#0F172A] tabular-nums">
              {formattedBalance}
            </span>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={handlePrimaryCta}
              className="flex-1 py-2.5 px-4 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              {active.ctaText}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}