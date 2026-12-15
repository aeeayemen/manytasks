"use client";

import { useSimulation } from "@/context/SimulationContext";
import {
  MOCK_ADS,
  SEPOLIA_EXPLORER_URL,
  WITHDRAWAL_THRESHOLD_USD,
  formatUsd,
  shortenAddress,
  usdToEth,
} from "@/lib/constants";
import { AnimatedCounter } from "@/components/AnimatedCounter";
import { DashboardTab } from "@/components/Sidebar";

interface WalletConnectProps {
  onNavigateTab?: (tab: DashboardTab) => void;
}

export function WalletConnect({ onNavigateTab }: WalletConnectProps) {
  const {
    hasMetaMask,
    account,
    isCorrectNetwork,
    isConnecting,
    userBalanceEth,
    ethUsdRate,
    connectWallet,
    switchToSepolia,
    simState,
    fillBalanceToThreshold,
    attemptWithdrawal,
    isCheckingWithdrawal,
    withdrawalRequests,
    isAccountSuspended,
    resetSimulation,
  } = useSimulation();

  const progressPercent = Math.min(
    100,
    (simState.internalBalanceUsd / WITHDRAWAL_THRESHOLD_USD) * 100
  );
  const canWithdraw = simState.internalBalanceUsd >= WITHDRAWAL_THRESHOLD_USD;

  const adsCompleted = simState.watchedAdIds.length;
  const adsTotal = MOCK_ADS.length;
  const dailyGoalPercent = Math.round((adsCompleted / adsTotal) * 100);

  const activeTierName =
    simState.subscribedPackages.length > 0
      ? simState.subscribedPackages[simState.subscribedPackages.length - 1]
          .packageName
      : "العضوية القياسية";

  const latestUserWithdrawal = account
    ? withdrawalRequests.find(
        (r) => r.walletAddress.toLowerCase() === account.toLowerCase()
      )
    : undefined;

  return (
    <div className="space-y-6">
      {/* MetaMask / Network / Suspension Alerts */}
      {!hasMetaMask && (
        <div className="rounded-lg border border-[#FDE68A] bg-[#FEF3C7] px-4 py-3 flex items-center gap-3 text-xs text-[#92400E]">
          <i className="fa-solid fa-circle-exclamation text-[#D97706] text-base shrink-0" />
          <span>
            لم يتم اكتشاف إضافة <strong>MetaMask</strong> في المتصفح. يرجى
            تثبيتها وتفعيل شبكة Sepolia لإجراء المعاملات.
          </span>
        </div>
      )}

      {account && !isCorrectNetwork && (
        <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#991B1B]">
          <div className="flex items-center gap-2.5">
            <i className="fa-solid fa-network-wired text-[#DC2626] text-base shrink-0" />
            <span>
              أنت متصل بشبكة غير صحيحة. يرجى التبديل إلى{" "}
              <strong>Sepolia Testnet</strong>.
            </span>
          </div>
          <button
            type="button"
            onClick={switchToSepolia}
            className="px-3 py-1.5 rounded-md bg-[#DC2626] hover:bg-[#B91C1C] text-white font-semibold text-xs cursor-pointer shrink-0"
          >
            التبديل إلى Sepolia
          </button>
        </div>
      )}

      {isAccountSuspended && (
        <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 flex items-center gap-3 text-xs text-[#991B1B]">
          <i className="fa-solid fa-user-lock text-[#DC2626] text-base shrink-0" />
          <span>
            <strong>تم تعليق هذا الحساب من قبل الإدارة:</strong> تم إيقاف
            المهام والاشتراكات وطلبات السحب مؤقتاً.
          </span>
        </div>
      )}

      {/* Asymmetric 12-Column Grid (8 cols + 4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* 8 Cols: Sub-Wallet & Withdrawal Card */}
        <section className="lg:col-span-8 bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl shadow-[0_1px_3px_rgba(15,23,42,0.04)] p-6 flex flex-col justify-between">
          {/* Card Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-[#E2E8F0]">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-[#0F172A]">
                  المحفظة الفرعية وبوابة السحب
                </h2>
                <span className="text-xs font-mono text-[#64748B] bg-[#F1F5F9] px-2 py-0.5 rounded">
                  #{simState.subWalletId}
                </span>
              </div>
              <p className="text-xs text-[#64748B] mt-1">
                {account
                  ? `متصل بالعنوان: ${shortenAddress(account)} • الرصيد الفعلي: ${userBalanceEth} ETH`
                  : "اربط محفظة MetaMask لبدء تتبع الرصيد وتنفيذ المهام."}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {!account ? (
                <button
                  type="button"
                  onClick={connectWallet}
                  disabled={isConnecting}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
                >
                  <i className="fa-solid fa-wallet text-[14px]" />
                  {isConnecting ? "جاري الربط..." : "ربط محفظة MetaMask"}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={resetSimulation}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2E8F0] hover:bg-[#F8FAFC] text-[#475569] text-xs font-medium transition-colors cursor-pointer"
                >
                  <i className="fa-solid fa-rotate-right text-[12px]" />
                  تصفير الحساب
                </button>
              )}
            </div>
          </div>

          {/* Crisp Tabular Balance + Inline Breakdown */}
          <div className="py-6 grid grid-cols-1 sm:grid-cols-3 gap-6 border-b border-[#E2E8F0]">
            <div>
              <p className="text-xs font-medium text-[#64748B]">
                الرصيد الداخلي الحالي
              </p>
              <p className="text-3xl font-bold mt-1.5 tabular-nums text-[#0F172A]">
                <AnimatedCounter value={simState.internalBalanceUsd} />
              </p>
              <p className="text-xs font-mono text-[#64748B] mt-1 tabular-nums">
                ≈ {usdToEth(simState.internalBalanceUsd, ethUsdRate)} ETH
              </p>
            </div>

            <div className="sm:border-r sm:border-[#E2E8F0] sm:pr-6 flex flex-col justify-center space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#64748B]">أرباح الإعلانات</span>
                <span className="font-semibold text-[#059669] tabular-nums">
                  {formatUsd(simState.adRewardsUsd)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#64748B]">عمولات الإحالة</span>
                <span className="font-semibold text-[#0F172A] tabular-nums">
                  {formatUsd(simState.referralBonusesUsd)}
                </span>
              </div>
            </div>

            <div className="sm:border-r sm:border-[#E2E8F0] sm:pr-6 flex flex-col justify-center space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#64748B]">عوائد الباقات</span>
                <span className="font-semibold text-[#0F172A] tabular-nums">
                  {formatUsd(simState.packagePromisesUsd)} / أسبوع
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#64748B]">الحد الأدنى للسحب</span>
                <span className="font-semibold text-[#0F172A] tabular-nums">
                  {formatUsd(WITHDRAWAL_THRESHOLD_USD)}
                </span>
              </div>
            </div>
          </div>

          {/* Sleek Minimal Progress Bar & Withdrawal Actions */}
          <div className="pt-5 space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#475569]">
                  التقدم نحو حد السحب ({formatUsd(WITHDRAWAL_THRESHOLD_USD)})
                </span>
                <span className="font-semibold text-[#0F172A] tabular-nums">
                  {progressPercent.toFixed(1)}%
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-[#F1F5F9] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    canWithdraw ? "bg-[#059669]" : "bg-[#2563EB]"
                  }`}
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={attemptWithdrawal}
                  disabled={
                    !canWithdraw ||
                    isCheckingWithdrawal ||
                    !account ||
                    isAccountSuspended
                  }
                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg font-semibold text-xs transition-colors ${
                    canWithdraw && account && !isAccountSuspended
                      ? "bg-[#0F172A] hover:bg-[#1E293B] text-white cursor-pointer"
                      : "bg-[#F1F5F9] text-[#94A3B8] border border-[#E2E8F0] cursor-not-allowed"
                  }`}
                >
                  <i
                    className={`fa-solid ${
                      canWithdraw ? "fa-arrow-up-right-from-square" : "fa-lock"
                    } text-[13px]`}
                  />
                  {isCheckingWithdrawal ? "جاري المعالجة..." : "سحب الأرباح"}
                </button>

                <button
                  type="button"
                  onClick={fillBalanceToThreshold}
                  disabled={!account || isAccountSuspended}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] hover:bg-[#F8FAFC] text-[#2563EB] font-semibold text-xs transition-colors cursor-pointer disabled:opacity-50"
                >
                  <i className="fa-solid fa-gift text-[13px]" />
                  تفعيل مكافأة الترحيب ($1,000)
                </button>
              </div>

              {latestUserWithdrawal && (
                <div className="text-xs flex items-center gap-2">
                  <span
                    className={`px-2 py-1 rounded-md font-semibold ${
                      latestUserWithdrawal.status === "approved"
                        ? "bg-[#ECFDF5] text-[#059669]"
                        : latestUserWithdrawal.status === "rejected"
                        ? "bg-[#FEF2F2] text-[#DC2626]"
                        : "bg-[#FEF3C7] text-[#D97706]"
                    }`}
                  >
                    {latestUserWithdrawal.status === "approved"
                      ? `موافق عليه (${latestUserWithdrawal.id})`
                      : latestUserWithdrawal.status === "rejected"
                      ? `مرفوض (${latestUserWithdrawal.id})`
                      : `قيد المراجعة (${latestUserWithdrawal.id})`}
                  </span>
                  {latestUserWithdrawal.txHash && (
                    <a
                      href={`${SEPOLIA_EXPLORER_URL}/tx/${latestUserWithdrawal.txHash}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#2563EB] hover:underline font-mono"
                    >
                      Etherscan
                    </a>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* 4 Cols: Realistic User Membership & Daily Click Goal Card */}
        <section className="lg:col-span-4 bg-[#FFFFFF] rounded-xl border border-[#E2E8F0] p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#0F172A]">
                ملخص العضوية والنشاط
              </h3>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[#EFF6FF] text-[#2563EB]">
                {activeTierName}
              </span>
            </div>

            <div className="pb-4 border-b border-[#E2E8F0] space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#64748B]">هدف الإعلانات اليومي</span>
                <span className="font-semibold text-[#0F172A] tabular-nums">
                  {adsCompleted} / {adsTotal} ({dailyGoalPercent}%)
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-[#F1F5F9] overflow-hidden">
                <div
                  className="h-full bg-[#059669] rounded-full transition-all duration-500"
                  style={{ width: `${dailyGoalPercent}%` }}
                />
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#64748B]">سعر الصرف المباشر</span>
                <span className="font-semibold text-[#0F172A] tabular-nums">
                  1 ETH = {formatUsd(ethUsdRate)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#64748B]">الإحالات المسجلة</span>
                <span className="font-semibold text-[#0F172A] tabular-nums">
                  {simState.referralCount}
                </span>
              </div>
            </div>
          </div>

          <div className="pt-5 mt-5 border-t border-[#E2E8F0] flex flex-col gap-2">
            <button
              type="button"
              onClick={() => onNavigateTab?.("packages")}
              className="w-full py-2.5 px-3 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              ترقية الباقة لزيادة العائد
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab?.("ads")}
              className="w-full py-2 px-3 rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] hover:bg-[#F8FAFC] text-[#0F172A] text-xs font-medium transition-colors cursor-pointer"
            >
              متابعة مهام الإعلانات اليومية
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
