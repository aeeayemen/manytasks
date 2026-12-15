"use client";

import { useState } from "react";
import { useSimulation } from "@/context/SimulationContext";
import { SEPOLIA_EXPLORER_URL, formatUsd } from "@/lib/constants";

export function MasterVaultMonitor() {
  const {
    masterVaultAddress,
    setMasterVaultAddress,
    masterVaultBalanceEth,
    masterVaultBalanceUsd,
    isRefreshingVault,
    refreshVaultBalance,
    xrayMode,
  } = useSimulation();

  const [isEditing, setIsEditing] = useState(false);
  const [draftAddress, setDraftAddress] = useState(masterVaultAddress);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setMasterVaultAddress(draftAddress.trim());
    setIsEditing(false);
  };

  return (
    <section
      className={`rounded-2xl border p-5 sm:p-6 shadow-xl transition-colors duration-300 ${
        xrayMode
          ? "border-rose-500/40 bg-gradient-to-l from-[#140914] via-[#170914] to-rose-950/30"
          : "border-blue-500/25 bg-gradient-to-l from-[#0b1530] via-[#0b1530] to-[#0e224d]"
      }`}
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div
            className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border text-xs font-semibold ${
              xrayMode
                ? "bg-rose-500/15 border-rose-500/40 text-rose-300"
                : "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
            }`}
          >
            <i className="fa-solid fa-vault" />
            مراقب المحفظة الأساسية للشركة (Account 1 - Master Vault)
          </div>
          <h2 className="text-lg sm:text-xl font-extrabold text-white">
            السيولة الحقيقية المتاحة على شبكة Sepolia Testnet
          </h2>
          <p className="text-xs sm:text-sm text-slate-400">
            تستقبل هذه المحفظة المدفوعات المباشرة للاشتراكات، ويتم قراءة رصيدها
            لحظياً من شبكة البلوكتشين.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="rounded-xl bg-[#060d1f] border border-blue-500/20 px-4 py-3 min-w-[210px]">
            <p className="text-[11px] text-slate-400">الرصيد الفعلي (On-Chain)</p>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-xl font-extrabold text-emerald-400 font-mono">
                {masterVaultBalanceEth} ETH
              </span>
              <span className="text-xs font-bold text-slate-300">
                (≈ {formatUsd(masterVaultBalanceUsd)})
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={refreshVaultBalance}
            disabled={isRefreshingVault}
            className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-blue-600/25 hover:bg-blue-600/40 text-sky-200 border border-blue-500/30 text-xs font-bold transition-colors cursor-pointer disabled:opacity-60"
          >
            <i
              className={`fa-solid fa-arrows-rotate ${
                isRefreshingVault ? "animate-spin" : ""
              }`}
            />
            تحديث الرصيد الحي
          </button>
        </div>
      </div>

      <div className="mt-4 pt-4 border-t border-blue-500/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {!isEditing ? (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-400">عنوان المحفظة الأساسية:</span>
            <code className="font-mono text-slate-200 bg-[#060d1f] px-2.5 py-1 rounded-lg border border-blue-500/20 break-all">
              {masterVaultAddress}
            </code>
            <a
              href={`${SEPOLIA_EXPLORER_URL}/address/${masterVaultAddress}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-sky-400 hover:text-sky-300 font-semibold"
            >
              <i className="fa-solid fa-arrow-up-right-from-square text-[11px]" />
              Etherscan
            </a>
            <button
              type="button"
              onClick={() => {
                setDraftAddress(masterVaultAddress);
                setIsEditing(true);
              }}
              className="text-sky-300 hover:text-sky-200 font-semibold mr-2 cursor-pointer"
            >
              <i className="fa-solid fa-pen-to-square ml-1" />
              تغيير عنوان العرض
            </button>
          </div>
        ) : (
          <form
            onSubmit={handleSave}
            className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full"
          >
            <input
              type="text"
              value={draftAddress}
              onChange={(e) => setDraftAddress(e.target.value)}
              placeholder="0x..."
              dir="ltr"
              className="flex-1 rounded-xl bg-[#060d1f] border border-blue-500/30 px-3 py-2 text-xs font-mono text-slate-100 focus:outline-none focus:border-sky-400"
            />
            <div className="flex items-center gap-2">
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs cursor-pointer"
              >
                حفظ العنوان
              </button>
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs cursor-pointer"
              >
                إلغاء
              </button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
