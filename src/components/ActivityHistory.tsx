"use client";

import { useSimulation } from "@/context/SimulationContext";
import { usePreferences } from "@/context/PreferencesContext";
import { SEPOLIA_EXPLORER_URL, formatUsd } from "@/lib/constants";
import { ActivityType } from "@/types/simulation";

export function ActivityHistory() {
  const { simState } = useSimulation();
  const { t, lang, dir } = usePreferences();

  const ACTIVITY_META: Record<
    ActivityType,
    { label: string; badgeClass: string; statusText: string }
  > = {
    ad: {
      label: lang === "ar" ? "إعلان" : "Ad",
      badgeClass: "bg-[#EFF6FF] text-[#2563EB]",
      statusText: lang === "ar" ? "مقيد بالمحفظة" : "Credited",
    },
    package: {
      label: lang === "ar" ? "اشتراك باقة" : "Package",
      badgeClass: "bg-[#ECFDF5] text-[#059669]",
      statusText: lang === "ar" ? "مؤكد على الشبكة" : "Confirmed",
    },
    referral: {
      label: lang === "ar" ? "إحالة" : "Referral",
      badgeClass: "bg-[#F1F5F9] text-[#475569]",
      statusText: lang === "ar" ? "مقيد بالمحفظة" : "Credited",
    },
    demo_fill: {
      label: lang === "ar" ? "مكافأة" : "Bonus",
      badgeClass: "bg-[#FEF3C7] text-[#D97706]",
      statusText: lang === "ar" ? "مكافأة مضافة" : "Added",
    },
    withdraw_failed: {
      label: lang === "ar" ? "طلب سحب" : "Withdraw",
      badgeClass: "bg-[#FEF2F2] text-[#DC2626]",
      statusText: lang === "ar" ? "قيد المراجعة" : "Pending Review",
    },
  };

  return (
    <section className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
      <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
        <h3 className="text-sm font-bold text-[#0F172A]">
          {t.history.title}
        </h3>
        <span className="text-xs text-[#64748B] tabular-nums">
          {simState.logs.length} {t.history.countLabel}
        </span>
      </div>

      {simState.logs.length === 0 ? (
        <p className="text-xs text-[#64748B] py-10 text-center">
          {t.history.empty}
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className={`w-full ${dir === "rtl" ? "text-right" : "text-left"} text-xs border-collapse`}>
            <thead>
              <tr className="border-b border-[#E2E8F0] text-[#64748B] bg-[#F8FAFC]">
                <th className="py-3 px-4 font-semibold">{t.history.colType}</th>
                <th className="py-3 px-4 font-semibold">{t.history.colDetails}</th>
                <th className="py-3 px-4 font-semibold">{t.history.colAmount}</th>
                <th className="py-3 px-4 font-semibold">{t.history.colStatus}</th>
                <th className="py-3 px-4 font-semibold">{t.history.colProof}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {simState.logs.map((log) => {
                const meta = ACTIVITY_META[log.type];
                return (
                  <tr
                    key={log.id}
                    className="hover:bg-[#F8FAFC] transition-colors"
                  >
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-md text-[11px] font-semibold ${meta.badgeClass}`}
                      >
                        {meta.label}
                      </span>
                    </td>
                    <td className="py-3 px-4 min-w-[200px]">
                      <p className="font-semibold text-[#0F172A]">{log.title}</p>
                      {log.details && (
                        <p className="text-[11px] text-[#64748B] mt-0.5">
                          {log.details}
                        </p>
                      )}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap font-bold text-[#0F172A] tabular-nums">
                      {formatUsd(log.amountUsd)}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-[#475569]">
                      {meta.statusText}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap font-mono">
                      {log.txHash ? (
                        <a
                          href={`${SEPOLIA_EXPLORER_URL}/tx/${log.txHash}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#2563EB] hover:underline"
                        >
                          {log.txHash.slice(0, 8)}...{log.txHash.slice(-6)}
                        </a>
                      ) : (
                        <span className="text-[#94A3B8]">{t.history.local}</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
