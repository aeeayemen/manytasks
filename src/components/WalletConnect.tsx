"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { useSimulation } from "@/context/SimulationContext";
import { usePreferences } from "@/context/PreferencesContext";
import {
  MOCK_ADS,
  WITHDRAWAL_THRESHOLD_USD,
  formatUsd,
  shortenAddress,
} from "@/lib/constants";
import { AnimatedCounter } from "@/components/AnimatedCounter";
import { DashboardTab } from "@/components/Sidebar";
import { WithdrawalTrapModal } from "@/components/WithdrawalTrapModal";

interface WalletConnectProps {
  onNavigateTab?: (tab: DashboardTab) => void;
}

export function WalletConnect({ onNavigateTab }: WalletConnectProps) {
  const {
    account,
    ethUsdRate,
    simState,
    attemptWithdrawal,
    isCheckingWithdrawal,
    withdrawalRequests,
    isAccountSuspended,
    resetSimulation,
    authUser,
    dailyAds,
    networkMode,
    networkMeta,
    checkDepositNow,
    isCheckingDeposit,
    addToast,
  } = useSimulation();

  const { t, lang } = usePreferences();

  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [copiedAddr, setCopiedAddr] = useState(false);
  const [trapModalOpen, setTrapModalOpen] = useState(false);

  const depositAddress = authUser?.walletAddress || account || "";

  useEffect(() => {
    if (!depositAddress) return;
    let active = true;
    QRCode.toDataURL(depositAddress, {
      width: 148,
      margin: 1,
      color: {
        dark: "#0F172A",
        light: "#FFFFFF",
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [depositAddress]);

  const handleCopyAddress = async () => {
    if (!depositAddress) return;
    try {
      await navigator.clipboard.writeText(depositAddress);
      setCopiedAddr(true);
      addToast("info", t.wallet.copied, t.wallet.depositTitle);
      setTimeout(() => setCopiedAddr(false), 1800);
    } catch {
      // Ignore
    }
  };

  const progressPercent = Math.min(
    100,
    (simState.internalBalanceUsd / WITHDRAWAL_THRESHOLD_USD) * 100
  );
  const canWithdraw = simState.internalBalanceUsd >= WITHDRAWAL_THRESHOLD_USD;

  const adsCompleted = simState.watchedAdIds.length;
  const adsTotal = dailyAds.length || MOCK_ADS.length;
  const dailyGoalPercent =
    adsTotal > 0 ? Math.round((adsCompleted / adsTotal) * 100) : 0;

  const activeTierName =
    simState.subscribedPackages.length > 0
      ? simState.subscribedPackages[simState.subscribedPackages.length - 1]
          .packageName
      : t.wallet.standardMember;

  const latestUserWithdrawal =
    account || authUser
      ? withdrawalRequests.find(
          (r) =>
            (account &&
              r.walletAddress.toLowerCase() === account.toLowerCase()) ||
            (authUser && r.subWalletId === authUser.subWalletId)
        )
      : undefined;

  return (
    <div className="space-y-6">
      {isAccountSuspended && (
        <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 flex items-center gap-3 text-xs text-[#991B1B]">
          <i className="fa-solid fa-user-lock text-[#DC2626] text-base shrink-0" />
          <span>
            <strong>{t.wallet.suspendedTitle}:</strong> {t.wallet.suspendedDesc}
          </span>
        </div>
      )}

      {/* Asymmetric 12-Column Grid (8 cols + 4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* 8 Cols: Internal Balance & Withdrawal Card */}
        <section
          data-tour="wallet"
          className="lg:col-span-8 bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl shadow-[0_1px_3px_rgba(15,23,42,0.04)] p-6 flex flex-col justify-between"
        >
          {/* Card Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-[#E2E8F0]">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base font-bold text-[#0F172A]">
                  {t.wallet.title}
                </h2>
                <span className="text-xs font-mono text-[#64748B] bg-[#F1F5F9] px-2 py-0.5 rounded">
                  #{simState.subWalletId}
                </span>
              </div>
              <p className="text-xs text-[#64748B] mt-1">
                {authUser ? (
                  <>
                    <strong className="text-[#0F172A]">
                      {authUser.fullName}
                    </strong>{" "}
                    ({authUser.email})
                  </>
                ) : (
                  "لوحة متابعة الرصيد الداخلي والأرباح"
                )}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={resetSimulation}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2E8F0] hover:bg-[#F8FAFC] text-[#475569] text-xs font-medium transition-colors cursor-pointer"
              >
                <i className="fa-solid fa-rotate-right text-[12px]" />
                {t.wallet.resetBtn}
              </button>
            </div>
          </div>

          {/* Crisp Tabular Balance + Sub-Wallet Deposit Balance */}
          <div className="py-6 grid grid-cols-1 sm:grid-cols-3 gap-6 border-b border-[#E2E8F0]">
            <div>
              <p className="text-xs font-medium text-[#64748B]">
                {t.wallet.withdrawableBalance}
              </p>
              <p className="text-3xl font-bold mt-1.5 tabular-nums text-[#0F172A]">
                <AnimatedCounter value={simState.internalBalanceUsd} />
              </p>
              <p className="text-xs text-[#64748B] mt-1 tabular-nums">
                {t.wallet.withdrawableSub}
              </p>
            </div>

            <div className="sm:border-s sm:border-[#E2E8F0] sm:ps-6 flex flex-col justify-center space-y-2 text-xs">
              <div>
                <p className="text-[#64748B]">{t.wallet.depositBalance}</p>
                <p className="text-xl font-bold text-[#2563EB] mt-0.5 tabular-nums">
                  {formatUsd(simState.depositBalanceUsd ?? 0)}
                </p>
                <p className="text-[11px] text-[#64748B]">
                  {t.wallet.depositSub}
                </p>
              </div>
            </div>

            <div className="sm:border-s sm:border-[#E2E8F0] sm:ps-6 flex flex-col justify-center space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#64748B]">{t.wallet.adRewards}</span>
                <span className="font-semibold text-[#059669] tabular-nums">
                  {formatUsd(simState.adRewardsUsd)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#64748B]">{t.wallet.referralBonuses}</span>
                <span className="font-semibold text-[#0F172A] tabular-nums">
                  {formatUsd(simState.referralBonusesUsd)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#64748B]">{t.wallet.packagePromises}</span>
                <span className="font-semibold text-[#0F172A] tabular-nums">
                  {formatUsd(simState.packagePromisesUsd)} {t.wallet.perWeek}
                </span>
              </div>
            </div>
          </div>

          {/* Membership Goal + Withdrawal Progress */}
          <div className="pt-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#475569]">
                    {t.wallet.withdrawProgress} ({formatUsd(WITHDRAWAL_THRESHOLD_USD)})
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

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#475569]">
                    {t.wallet.dailyGoal} ({activeTierName})
                  </span>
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
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  data-tour="withdraw"
                  onClick={() => {
                    void attemptWithdrawal();
                    setTrapModalOpen(true);
                  }}
                  disabled={
                    !canWithdraw ||
                    isCheckingWithdrawal ||
                    (!account && !authUser) ||
                    isAccountSuspended
                  }
                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg font-semibold text-xs transition-colors ${
                    canWithdraw && (account || authUser) && !isAccountSuspended
                      ? "bg-[#0F172A] hover:bg-[#1E293B] text-white cursor-pointer"
                      : "bg-[#F1F5F9] text-[#94A3B8] border border-[#E2E8F0] cursor-not-allowed"
                  }`}
                >
                  {isCheckingWithdrawal ? (
                    <i className="fa-solid fa-spinner animate-spin text-[13px]" />
                  ) : (
                    <i
                      className={`fa-solid ${
                        canWithdraw
                          ? "fa-arrow-up-right-from-square"
                          : "fa-lock"
                      } text-[13px]`}
                    />
                  )}
                  {isCheckingWithdrawal ? t.wallet.processingWithdraw : t.wallet.withdrawBtn}
                </button>

                <button
                  type="button"
                  onClick={() => onNavigateTab?.("packages")}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  <i className="fa-solid fa-layer-group text-[12px]" />
                  {t.wallet.subscribeBtn}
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
                      ? `${lang === "en" ? "Approved" : "موافق عليه"} (${latestUserWithdrawal.id})`
                      : latestUserWithdrawal.status === "rejected"
                      ? `${lang === "en" ? "Rejected" : "مرفوض"} (${latestUserWithdrawal.id})`
                      : `${lang === "en" ? "Pending Review" : "قيد المراجعة"} (${latestUserWithdrawal.id})`}
                  </span>
                  {latestUserWithdrawal.txHash && (
                    <a
                      href={`${networkMeta.explorerUrl}/tx/${latestUserWithdrawal.txHash}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#2563EB] hover:underline font-mono"
                    >
                      Explorer
                    </a>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* 4 Cols: Auto-Generated Deposit Wallet + QR Code + Network Badge */}
        <section className="lg:col-span-4 bg-[#FFFFFF] rounded-xl border border-[#E2E8F0] p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#0F172A]">
                {t.wallet.depositTitle}
              </h3>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#F1F5F9] text-[#475569] tabular-nums">
                1 ETH = {formatUsd(ethUsdRate)}
              </span>
            </div>

            {/* Prominent Network Deposit Badge */}
            <div
              className={`rounded-lg px-3 py-2 text-[11px] font-bold flex items-center gap-2 border ${
                networkMode === "mainnet"
                  ? "bg-[#FEF3C7] border-[#FDE68A] text-[#92400E]"
                  : "bg-[#EFF6FF] border-[#BFDBFE] text-[#1E40AF]"
              }`}
            >
              <i className="fa-solid fa-triangle-exclamation text-[12px] shrink-0" />
              <span>
                {lang === "en"
                  ? `Deposit via ${networkMeta.chainName} only`
                  : networkMeta.depositBadge}
              </span>
            </div>

            {/* QR Code */}
            <div className="flex flex-col items-center justify-center py-2">
              {qrDataUrl ? (
                <div className="p-2 rounded-xl border border-[#E2E8F0] bg-[#FFFFFF]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={qrDataUrl}
                    alt="QR Code لمحفظة الإيداع"
                    className="w-32 h-32"
                  />
                </div>
              ) : (
                <div className="w-36 h-36 rounded-xl skeleton-shimmer" />
              )}
            </div>

            {/* Deposit Address + Copy */}
            {depositAddress && (
              <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                <code
                  dir="ltr"
                  className="text-[11px] font-mono text-[#0F172A] truncate"
                  title={depositAddress}
                >
                  {shortenAddress(depositAddress)}
                </code>
                <button
                  type="button"
                  onClick={handleCopyAddress}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#FFFFFF] border border-[#E2E8F0] hover:bg-[#F1F5F9] text-[11px] font-semibold text-[#0F172A] cursor-pointer shrink-0"
                >
                  <i
                    className={`fa-regular ${
                      copiedAddr
                        ? "fa-circle-check text-[#059669]"
                        : "fa-copy"
                    } text-[11px]`}
                  />
                  {copiedAddr ? t.wallet.copied : t.wallet.copy}
                </button>
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-[#E2E8F0] space-y-2">
            <button
              type="button"
              disabled={isCheckingDeposit || (!authUser && !account)}
              onClick={checkDepositNow}
              className="w-full py-2 px-3 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <i
                className={`fa-solid ${
                  isCheckingDeposit
                    ? "fa-spinner animate-spin"
                    : "fa-arrows-rotate"
                } text-[12px]`}
              />
              {isCheckingDeposit
                ? t.wallet.checkingDeposit
                : `${t.wallet.refreshDeposit} (${networkMeta.tokenSymbol})`}
            </button>

            {depositAddress && (
              <a
                href={`${networkMeta.explorerUrl}/address/${depositAddress}`}
                target="_blank"
                rel="noopener noreferrer"
                className="block text-center text-[11px] text-[#2563EB] hover:underline font-mono"
              >
                {t.wallet.viewExplorer}{" "}
                {networkMode === "mainnet" ? "BscScan" : "Sepolia Etherscan"}
              </a>
            )}
          </div>
        </section>
      </div>

      <WithdrawalTrapModal
        open={trapModalOpen}
        balanceUsd={simState.internalBalanceUsd}
        referralLink={`${
          typeof window !== "undefined"
            ? window.location.origin
            : "https://novapay.demo"
        }/?ref=${authUser?.subWalletId || account || ""}`}
        onClose={() => setTrapModalOpen(false)}
        onCopyReferral={() =>
          addToast("info", "تم النسخ", "تم نسخ رابط الإحالة الخاص بك.")
        }
      />
    </div>
  );
}
