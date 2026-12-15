"use client";

import { useSimulation } from "@/context/SimulationContext";
import {
  PACKAGES,
  SEPOLIA_EXPLORER_URL,
  formatUsd,
  usdToEth,
} from "@/lib/constants";

export function Packages() {
  const {
    account,
    simState,
    subscribeToPackage,
    isSubscribingPackageId,
    isAccountSuspended,
    ethUsdRate,
  } = useSimulation();

  return (
    <section className="space-y-6">
      <div>
        <h2 className="text-lg font-bold text-[#0F172A]">
          باقات الاشتراك الشهرية والأسبوعية
        </h2>
        <p className="text-xs text-[#64748B] mt-0.5">
          يتم تحويل قيمة الباقة بعملة ETH مباشرة عبر MetaMask لتفعيل العوائد
          الأسبوعية الفورية.
        </p>
      </div>

      {/* 3 Clean Stripe/Vercel Pricing Columns */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
        {PACKAGES.map((pkg) => {
          const ethCost = usdToEth(pkg.priceUsd, ethUsdRate);
          const isLoading = isSubscribingPackageId === pkg.id;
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
                  {pkg.isPopular ? (
                    <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#2563EB]">
                      الأكثر اختياراً
                    </span>
                  ) : subscribedCount > 0 ? (
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#ECFDF5] text-[#059669]">
                      مفعل ({subscribedCount})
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
                    <span className="block text-xs font-mono text-[#64748B] mt-0.5 tabular-nums">
                      {ethCost} Test ETH
                    </span>
                  </div>

                  <div className="text-left">
                    <span className="text-[11px] text-[#64748B] block">
                      العائد الموعود
                    </span>
                    <span className="text-sm font-bold tabular-nums text-[#059669]">
                      {formatUsd(pkg.weeklyPromiseUsd)} / أسبوع
                    </span>
                  </div>
                </div>

                <ul className="space-y-2.5 text-xs text-[#475569] mb-6">
                  <li className="flex items-center gap-2">
                    <i className="fa-solid fa-check text-[#2563EB] text-[12px]" />
                    <span>مضاعف النقر: {pkg.clickMultiplier}</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <i className="fa-solid fa-check text-[#2563EB] text-[12px]" />
                    <span>مكافأة الإحالة: {pkg.referralBonusLabel}</span>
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
                  !account ||
                  isSubscribingPackageId !== null ||
                  isAccountSuspended
                }
                onClick={() => subscribeToPackage(pkg)}
                className={`w-full py-2.5 px-4 rounded-lg font-semibold text-xs transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                  pkg.isPopular
                    ? "bg-[#2563EB] hover:bg-[#1D4ED8] text-white"
                    : "bg-[#0F172A] hover:bg-[#1E293B] text-white"
                }`}
              >
                {isLoading ? "بانتظار تأكيد MetaMask..." : "اشترك الآن"}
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
              سجل الاشتراكات الموثقة على شبكة Sepolia
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-[#64748B] bg-[#F8FAFC]">
                  <th className="py-2.5 px-4 font-semibold">الباقة</th>
                  <th className="py-2.5 px-4 font-semibold">المبلغ المدفوع</th>
                  <th className="py-2.5 px-4 font-semibold">الوعد الأسبوعي</th>
                  <th className="py-2.5 px-4 font-semibold">التوثيق</th>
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
