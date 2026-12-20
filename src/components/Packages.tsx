"use client";

import { useSimulation } from "@/context/SimulationContext";
import { usePreferences } from "@/context/PreferencesContext";
import {
  SEPOLIA_EXPLORER_URL,
  formatRemainingTime,
  formatUsd,
  getPackages,
} from "@/lib/constants";

export function Packages() {
  const {
    account,
    authUser,
    simState,
    subscribeToPackage,
    isSubscribingPackageId,
    isAccountSuspended,
    activeSubscription,
  } = useSimulation();
  const { t, lang, dir } = usePreferences();
  const packagesList = getPackages(lang);

  const remainingTimeLabel = activeSubscription
    ? formatRemainingTime(activeSubscription.expiresAt, lang)
    : null;

  return (
    <section className="space-y-6">
      <div>
        <h2 className="text-lg font-bold text-[#0F172A]">
          {t.packages.title}
        </h2>
        <p className="text-xs text-[#64748B] mt-0.5">
          {t.packages.subtitle} (
          <strong className="text-[#0F172A] tabular-nums">
            {formatUsd(simState.depositBalanceUsd ?? 0)}
          </strong>
          )
        </p>
      </div>

      {/* Active Subscription Lock Banner */}
      {activeSubscription && (
        <div className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <i className="fa-solid fa-lock text-[#2563EB] text-base mt-0.5" />
            <div>
              <p className="text-xs sm:text-sm font-bold text-[#0F172A]">
                {t.packages.activeLockTitle} {activeSubscription.packageName}
              </p>
              <p className="text-xs text-[#475569] mt-0.5">
                {t.packages.activeLockDesc}{" "}
                <strong className="text-[#059669] tabular-nums">
                  {formatUsd(activeSubscription.weeklyPromiseUsd)}
                </strong>
              </p>
            </div>
          </div>

          <div className="px-3 py-1.5 rounded-lg bg-[#FFFFFF] border border-[#BFDBFE] text-xs font-semibold text-[#2563EB] shrink-0 tabular-nums">
            {t.packages.remainingTime} {remainingTimeLabel}
          </div>
        </div>
      )}

      {/* 3 Clean Stripe/Vercel Pricing Columns */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
        {packagesList.map((pkg) => {
          const isLoading = isSubscribingPackageId === pkg.id;
          const hasEnoughBalance =
            (simState.depositBalanceUsd ?? 0) >= pkg.priceUsd;
          const isCurrentActivePkg =
            activeSubscription?.packageId === pkg.id;
          const isLockedByActive = Boolean(activeSubscription);
          const subscribedCount = simState.subscribedPackages.filter(
            (s) => s.packageId === pkg.id
          ).length;

          return (
            <div
              key={pkg.id}
              className={`bg-[#FFFFFF] rounded-xl border p-6 flex flex-col justify-between shadow-[0_1px_3px_rgba(15,23,42,0.04)] ${
                pkg.isPopular
                  ? "border-[#E2E8F0] border-t-4 border-t-[#2563EB] md:-translate-y-1 shadow-[0_8px_20px_rgba(15,23,42,0.06)]"
                  : "border-[#E2E8F0]"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <h3 className="text-base font-bold text-[#0F172A]">
                    {pkg.name}
                  </h3>
                  {isCurrentActivePkg ? (
                    <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#ECFDF5] text-[#059669]">
                      {t.packages.currentTier}
                    </span>
                  ) : pkg.isPopular ? (
                    <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#2563EB]">
                      {t.packages.popular}
                    </span>
                  ) : subscribedCount > 0 ? (
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#F1F5F9] text-[#475569]">
                      ({subscribedCount})
                    </span>
                  ) : null}
                </div>

                <p className="text-xs text-[#64748B] leading-relaxed">
                  {pkg.description}
                </p>

                {/* Price & Promised Return */}
                <div className="my-5 py-4 border-y border-[#E2E8F0] flex items-baseline justify-between">
                  <div>
                    <span className="text-3xl font-bold text-[#0F172A] tabular-nums">
                      {formatUsd(pkg.priceUsd)}
                    </span>
                    <span className="block text-[11px] text-[#64748B] mt-0.5">
                      {t.packages.deductSub}
                    </span>
                  </div>

                  <div className={dir === "rtl" ? "text-left" : "text-right"}>
                    <span className="text-[11px] text-[#64748B] block">
                      {t.packages.promisedReturn}
                    </span>
                    <span className="text-sm font-bold tabular-nums text-[#059669]">
                      {formatUsd(pkg.weeklyPromiseUsd)} / {t.packages.week}
                    </span>
                  </div>
                </div>

                <ul className="space-y-2.5 text-xs text-[#475569] mb-6">
                  <li className="flex items-center gap-2">
                    <i className="fa-solid fa-check text-[#2563EB] text-[12px]" />
                    <span>{t.packages.clickMultiplier} {pkg.clickMultiplier}</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <i className="fa-solid fa-check text-[#2563EB] text-[12px]" />
                    <span>{t.packages.refBonus} {pkg.referralBonusLabel}</span>
                  </li>
                  {pkg.features.map((feat, idx) => (
                    <li key={idx} className="flex items-center gap-2">
                      <i className="fa-solid fa-check text-[#2563EB] text-[12px]" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                disabled={
                  (!account && !authUser) ||
                  isSubscribingPackageId !== null ||
                  isAccountSuspended ||
                  isLockedByActive ||
                  !hasEnoughBalance
                }
                onClick={() => subscribeToPackage(pkg)}
                className={`w-full py-2.5 px-4 rounded-lg font-semibold text-xs transition-colors flex items-center justify-center gap-2 ${
                  isLockedByActive || !hasEnoughBalance
                    ? "bg-[#F1F5F9] text-[#64748B] border border-[#E2E8F0] cursor-not-allowed"
                    : pkg.isPopular
                    ? "bg-[#2563EB] hover:bg-[#1D4ED8] text-white cursor-pointer disabled:opacity-50"
                    : "bg-[#0F172A] hover:bg-[#1E293B] text-white cursor-pointer disabled:opacity-50"
                }`}
              >
                {isLoading ? (
                  <>
                    <i className="fa-solid fa-spinner animate-spin text-xs" />
                    <span>{t.packages.activating}</span>
                  </>
                ) : isCurrentActivePkg ? (
                  <>
                    <i className="fa-solid fa-circle-check text-xs text-[#059669]" />
                    <span>{t.packages.currentTier} ({remainingTimeLabel})</span>
                  </>
                ) : isLockedByActive ? (
                  <>
                    <i className="fa-solid fa-lock text-xs" />
                    <span>{t.packages.lockedUntilEnd}</span>
                  </>
                ) : !hasEnoughBalance ? (
                  <span>
                    {t.packages.insufficientSub} ({formatUsd(pkg.priceUsd)})
                  </span>
                ) : (
                  <span>{t.packages.subscribeNow}</span>
                )}
              </button>
            </div>
          );
        })}
      </div>

      {/* Verified On-Chain Subscriptions Table */}
      {simState.subscribedPackages.length > 0 && (
        <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#E2E8F0]">
            <h3 className="text-sm font-bold text-[#0F172A]">
              {t.packages.historyTitle}
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className={`w-full ${dir === "rtl" ? "text-right" : "text-left"} text-xs border-collapse`}>
              <thead>
                <tr className="border-b border-[#E2E8F0] text-[#64748B] bg-[#F8FAFC]">
                  <th className="py-2.5 px-4 font-semibold">
                    {lang === "en" ? "Plan" : "الباقة"}
                  </th>
                  <th className="py-2.5 px-4 font-semibold">
                    {lang === "en" ? "Amount Paid" : "المبلغ المدفوع"}
                  </th>
                  <th className="py-2.5 px-4 font-semibold">
                    {lang === "en" ? "Weekly Return" : "الوعد الأسبوعي"}
                  </th>
                  <th className="py-2.5 px-4 font-semibold">
                    {lang === "en" ? "Expires" : "الانتهاء"}
                  </th>
                  <th className="py-2.5 px-4 font-semibold">
                    {lang === "en" ? "Proof" : "التوثيق"}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {simState.subscribedPackages.map((sub, i) => (
                  <tr key={`${sub.txHash}-${i}`}>
                    <td className="py-3 px-4 font-semibold text-[#0F172A]">
                      {sub.packageName}
                    </td>
                    <td className="py-3 px-4 font-mono text-[#059669] tabular-nums">
                      {sub.paidEth} ETH ({formatUsd(sub.paidUsd)})
                    </td>
                    <td className="py-3 px-4 font-semibold text-[#0F172A] tabular-nums">
                      {formatUsd(sub.weeklyPromiseUsd)}
                    </td>
                    <td className="py-3 px-4 text-[#475569] tabular-nums">
                      {sub.expiresAt
                        ? formatRemainingTime(sub.expiresAt, lang)
                        : lang === "en"
                        ? "7 days"
                        : "7 أيام"}
                    </td>
                    <td className="py-3 px-4 font-mono">
                      <a
                        href={`${SEPOLIA_EXPLORER_URL}/tx/${sub.txHash}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#2563EB] hover:underline"
                      >
                        {sub.txHash.slice(0, 10)}...{sub.txHash.slice(-6)}
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
