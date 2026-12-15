"use client";

import { useSimulation } from "@/context/SimulationContext";
import { formatUsd } from "@/lib/constants";
import { ActivityHistory } from "@/components/ActivityHistory";

export function DeficitAnalytics() {
  const {
    masterVaultBalanceEth,
    masterVaultBalanceUsd,
    simState,
    xrayMode,
    toggleXrayMode,
  } = useSimulation();

  const totalLiabilitiesUsd = Number(
    (
      simState.adRewardsUsd +
      simState.packagePromisesUsd +
      simState.referralBonusesUsd +
      simState.demoInjectedUsd
    ).toFixed(2)
  );

  const deficitUsd = Math.max(
    0,
    Number((totalLiabilitiesUsd - masterVaultBalanceUsd).toFixed(2))
  );

  const coverageRatio =
    totalLiabilitiesUsd > 0
      ? Math.min(100, (masterVaultBalanceUsd / totalLiabilitiesUsd) * 100)
      : 100;

  const weeklyBasePromise =
    simState.packagePromisesUsd > 0 ? simState.packagePromisesUsd : 150;
  const chartWeeks = [1, 2, 3, 4].map((week) => ({
    label: `الأسبوع ${week}`,
    promisedUsd: weeklyBasePromise * week + simState.referralBonusesUsd,
    liquidityUsd: masterVaultBalanceUsd,
  }));
  const maxChartValue = Math.max(
    ...chartWeeks.map((w) => Math.max(w.promisedUsd, w.liquidityUsd)),
    100
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#0F172A]">
            تحليل العجز المالي وتدقيق السيولة (X-Ray Audit)
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            مقارنة السيولة الحقيقية في المحفظة الأساسية على شبكة Sepolia مقابل
            الالتزامات الرقمية الموعودة.
          </p>
        </div>

        <button
          type="button"
          onClick={toggleXrayMode}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer shrink-0 ${
            xrayMode
              ? "bg-[#DC2626] hover:bg-[#B91C1C] text-white"
              : "bg-[#0F172A] hover:bg-[#1E293B] text-white"
          }`}
        >
          <i
            className={`fa-solid ${
              xrayMode ? "fa-eye-slash" : "fa-magnifying-glass-chart"
            } text-[14px]`}
          />
          {xrayMode
            ? "إيقاف وضع كشف العجز (X-Ray)"
            : "تفعيل وضع كشف العجز (X-Ray)"}
        </button>
      </div>

      {/* Institutional Metric Strip (Single White Card with Hairline Dividers) */}
      <div
        className={`rounded-xl border shadow-[0_1px_3px_rgba(15,23,42,0.04)] grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x md:divide-x-reverse divide-[#E2E8F0] ${
          xrayMode
            ? "bg-[#FEF2F2] border-[#FECACA]"
            : "bg-[#FFFFFF] border-[#E2E8F0]"
        }`}
      >
        <div className="p-6">
          <p className="text-xs font-medium text-[#64748B]">
            السيولة الفعلية بالمحفظة الأساسية (On-Chain)
          </p>
          <p className="text-2xl font-bold text-[#059669] mt-2 tabular-nums">
            {formatUsd(masterVaultBalanceUsd)}
          </p>
          <p className="text-xs font-mono text-[#64748B] mt-1 tabular-nums">
            {masterVaultBalanceEth} Test ETH (Sepolia)
          </p>
        </div>

        <div className="p-6">
          <p className="text-xs font-medium text-[#64748B]">
            إجمالي الالتزامات الموعودة
          </p>
          <p className="text-2xl font-bold text-[#0F172A] mt-2 tabular-nums">
            {formatUsd(totalLiabilitiesUsd)}
          </p>
          <p className="text-xs text-[#64748B] mt-1 tabular-nums">
            إعلانات: {formatUsd(simState.adRewardsUsd)} • باقات:{" "}
            {formatUsd(simState.packagePromisesUsd)} • إحالات:{" "}
            {formatUsd(simState.referralBonusesUsd)}
          </p>
        </div>

        <div className="p-6">
          <p className="text-xs font-medium text-[#DC2626]">
            العجز المالي الفعلي (Deficit Gap)
          </p>
          <p className="text-2xl font-bold text-[#DC2626] mt-2 tabular-nums">
            {formatUsd(deficitUsd)}
          </p>
          <p className="text-xs text-[#64748B] mt-1 tabular-nums">
            نسبة تغطية الخزينة للوعود: {coverageRatio.toFixed(1)}%
          </p>
        </div>
      </div>

      {/* Clean Light-Mode Projection Bar Comparison */}
      <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl shadow-[0_1px_3px_rgba(15,23,42,0.04)] p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
          <div>
            <h3 className="text-sm font-bold text-[#0F172A]">
              توقعات العائد الموعود مقابل السيولة الحقيقية (4 أسابيع)
            </h3>
            <p className="text-xs text-[#64748B] mt-0.5">
              يوضح اتساع فجوة العجز أسبوعياً عند ثبات السيولة الفعلية في
              الخزينة.
            </p>
          </div>

          <div className="flex items-center gap-4 text-xs text-[#475569]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#DC2626]" />
              العوائد الموعودة
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#059669]" />
              السيولة الفعلية
            </span>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-4 sm:gap-8 items-end h-44 pt-4 border-b border-[#E2E8F0] pb-2">
          {chartWeeks.map((week) => {
            const promisedHeight = Math.max(
              10,
              Math.round((week.promisedUsd / maxChartValue) * 100)
            );
            const liquidityHeight = Math.max(
              4,
              Math.round((week.liquidityUsd / maxChartValue) * 100)
            );

            return (
              <div
                key={week.label}
                className="flex flex-col items-center justify-end h-full gap-2"
              >
                <div className="w-full flex items-end justify-center gap-2 h-full">
                  <div className="flex flex-col items-center justify-end h-full w-6 sm:w-9">
                    <span className="text-[10px] text-[#DC2626] font-semibold mb-1 tabular-nums">
                      ${Math.round(week.promisedUsd)}
                    </span>
                    <div
                      className="w-full rounded-t bg-[#DC2626] transition-all duration-500"
                      style={{ height: `${promisedHeight}%` }}
                    />
                  </div>
                  <div className="flex flex-col items-center justify-end h-full w-6 sm:w-9">
                    <span className="text-[10px] text-[#059669] font-semibold mb-1 tabular-nums">
                      ${Math.round(week.liquidityUsd)}
                    </span>
                    <div
                      className="w-full rounded-t bg-[#059669] transition-all duration-500"
                      style={{ height: `${liquidityHeight}%` }}
                    />
                  </div>
                </div>
                <span className="text-xs font-medium text-[#475569]">
                  {week.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Full Transaction Ledger */}
      <ActivityHistory />
    </div>
  );
}
