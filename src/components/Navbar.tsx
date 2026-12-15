"use client";

import { useSimulation } from "@/context/SimulationContext";
import { formatUsd, shortenAddress } from "@/lib/constants";

export function Navbar() {
  const {
    account,
    isCorrectNetwork,
    isConnecting,
    userBalanceEth,
    simState,
    connectWallet,
    disconnectWallet,
    switchToSepolia,
  } = useSimulation();

  return (
    <header className="sticky top-0 z-40 w-full border-b border-blue-500/20 bg-[#060d1f]/90 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        {/* Brand Logo & Name */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-xl flex items-center justify-center shadow-lg shrink-0 relative border bg-gradient-to-br from-[#0e224d] via-blue-600 to-sky-400 border-sky-400/40 shadow-blue-500/30">
            <i className="fa-solid fa-shield-halved text-white text-lg" />
            <span className="absolute -bottom-1 -left-1 w-4 h-4 rounded-full bg-[#060d1f] border border-sky-400/60 flex items-center justify-center">
              <i className="fa-solid fa-bolt text-[8px] text-sky-300" />
            </span>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm sm:text-base font-extrabold text-white tracking-tight">
                نوفا باي
              </span>
              <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-blue-500/20 text-sky-300 border border-blue-400/30">
                NOVAPAY
              </span>
            </div>
            <h1 className="text-[11px] sm:text-xs font-semibold text-slate-300 truncate">
              منصة العوائد الرقمية ومكافآت الإعلانات الذكية
            </h1>
          </div>
        </div>

        {/* Dual-Currency Display (Cointiply Pattern) + Wallet */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Dual Currency Pill */}
          <div className="hidden md:flex items-center gap-2.5 px-3 py-1.5 rounded-xl border text-xs bg-[#0b1530] border-blue-500/25">
            <div className="flex items-center gap-1.5">
              <i className="fa-solid fa-dollar-sign text-sky-400 text-[11px]" />
              <span className="font-extrabold text-white">
                {formatUsd(simState.internalBalanceUsd)}
              </span>
              <span className="text-[10px] text-slate-400">داخلي</span>
            </div>
            <span className="text-slate-600">|</span>
            <div className="flex items-center gap-1.5">
              <i className="fa-brands fa-ethereum text-blue-400 text-[11px]" />
              <span className="font-mono font-bold text-blue-200">
                {userBalanceEth} ETH
              </span>
            </div>
          </div>

          {account ? (
            <>
              {!isCorrectNetwork && (
                <button
                  type="button"
                  onClick={switchToSepolia}
                  className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-bold bg-rose-500/20 text-rose-300 border border-rose-500/40 hover:bg-rose-500/30 transition-colors cursor-pointer"
                >
                  <i className="fa-solid fa-triangle-exclamation" />
                  <span className="hidden sm:inline">Sepolia</span>
                </button>
              )}

              <div className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-[#0b1530] border border-blue-500/25 text-xs font-mono text-slate-200">
                <span
                  className={`w-2 h-2 rounded-full ${
                    isCorrectNetwork ? "bg-emerald-400" : "bg-rose-400"
                  }`}
                />
                <span>{shortenAddress(account)}</span>
              </div>

              <button
                type="button"
                onClick={disconnectWallet}
                title="قطع الاتصال"
                className="p-2 rounded-xl bg-[#0b1530] border border-blue-500/25 text-slate-400 hover:text-rose-400 hover:border-rose-500/40 transition-colors cursor-pointer"
              >
                <i className="fa-solid fa-right-from-bracket text-sm" />
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={connectWallet}
              disabled={isConnecting}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-blue-500 to-sky-500 hover:from-blue-400 hover:to-sky-400 text-white font-bold text-xs sm:text-sm shadow-lg shadow-blue-500/25 transition-all disabled:opacity-60 cursor-pointer"
            >
              <i className="fa-solid fa-plug" />
              {isConnecting ? "جاري الربط..." : "ربط MetaMask"}
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
