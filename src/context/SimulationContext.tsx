"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import {
  BrowserProvider,
  JsonRpcProvider,
  formatEther,
  isAddress,
  parseEther,
} from "ethers";
import {
  AD_REWARD_USD,
  DEFAULT_MASTER_VAULT_ADDRESS,
  MOCK_ADS,
  REFERRAL_BONUS_USD,
  SEPOLIA_CHAIN_HEX,
  SEPOLIA_CHAIN_ID,
  SEPOLIA_RPC_URL,
  WITHDRAWAL_THRESHOLD_USD,
  computeDynamicAdReward,
  ethToUsd,
  formatRemainingTime,
  formatUsd,
  usdToEth,
} from "@/lib/constants";
import {
  ActivityLog,
  AuthUserProfile,
  MockAd,
  NetworkMode,
  PackagePlan,
  SubscribedPackage,
  ToastMessage,
  ToastType,
  TrackedUserAccount,
  WalletSimulationState,
  WithdrawalCheckResult,
  WithdrawalRequest,
  WithdrawalStatus,
} from "@/types/simulation";

interface Eip1193Provider {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
  on?: (event: string, listener: (...args: unknown[]) => void) => void;
  removeListener?: (
    event: string,
    listener: (...args: unknown[]) => void
  ) => void;
}

declare global {
  interface Window {
    ethereum?: Eip1193Provider;
  }
}

interface SimulationContextValue {
  hasMetaMask: boolean;
  account: string | null;
  chainId: number | null;
  isCorrectNetwork: boolean;
  isConnecting: boolean;
  userBalanceEth: string;
  masterVaultAddress: string;
  setMasterVaultAddress: (addr: string) => void;
  masterVaultBalanceEth: string;
  masterVaultBalanceUsd: number;
  ethUsdRate: number;
  isRefreshingVault: boolean;
  refreshVaultBalance: () => Promise<void>;
  connectWallet: () => Promise<void>;
  disconnectWallet: () => void;
  switchToSepolia: () => Promise<void>;
  simState: WalletSimulationState;
  completeAd: (adId: string, title: string) => void;
  subscribeToPackage: (pkg: PackagePlan) => Promise<void>;
  isSubscribingPackageId: string | null;
  simulateReferral: () => void;
  fillBalanceToThreshold: () => void;
  attemptWithdrawal: () => Promise<void>;
  isCheckingWithdrawal: boolean;
  lastWithdrawalCheck: WithdrawalCheckResult | null;
  clearWithdrawalCheck: () => void;
  resetSimulation: () => void;
  toasts: ToastMessage[];
  addToast: (
    type: ToastType,
    title: string,
    message: string,
    txHash?: string
  ) => void;
  removeToast: (id: string) => void;
  xrayMode: boolean;
  toggleXrayMode: () => void;
  suspendedAccounts: string[];
  isAccountSuspended: boolean;
  toggleSuspendAccount: (addr: string) => void;
  withdrawalRequests: WithdrawalRequest[];
  updateWithdrawalStatus: (
    id: string,
    status: WithdrawalStatus,
    reason?: string,
    txHash?: string
  ) => void;
  approveAndPayWithdrawal: (req: WithdrawalRequest) => Promise<void>;
  isPayingWithdrawalId: string | null;
  withdrawalsPaused: boolean;
  toggleWithdrawalsPaused: () => void;
  platformClosed: boolean;
  togglePlatformClosed: () => void;
  getAllTrackedUsers: () => TrackedUserAccount[];
  dbConnected: boolean;
  syncFromServer: () => Promise<void>;
  authUser: AuthUserProfile | null;
  isAuthLoading: boolean;
  logoutAccount: () => Promise<void>;
  dailyAds: MockAd[];
  activeSubscription: SubscribedPackage | null;
  networkMode: NetworkMode;
  networkMeta: {
    chainName: string;
    depositBadge: string;
    tokenSymbol: string;
    explorerUrl: string;
  };
  toggleNetworkMode: (mode: NetworkMode) => Promise<void>;
  checkDepositNow: () => Promise<void>;
  isCheckingDeposit: boolean;
}

const SimulationContext = createContext<SimulationContextValue | undefined>(
  undefined
);

function generateSubWalletId(address: string): string {
  const clean = address.replace(/^0x/i, "").toUpperCase();
  return `SUB-${clean.slice(0, 4)}-${clean.slice(-4)}`;
}

function createInitialState(address: string | null): WalletSimulationState {
  return {
    subWalletId: address ? generateSubWalletId(address) : "SUB-DEMO-0000",
    depositBalanceUsd: 0,
    internalBalanceUsd: 0,
    adRewardsUsd: 0,
    packagePromisesUsd: 0,
    referralBonusesUsd: 0,
    demoInjectedUsd: 0,
    watchedAdIds: [],
    subscribedPackages: [],
    referralCount: 0,
    logs: [],
  };
}

function getStorageKey(address: string): string {
  return `manytasks_sim_v1_${address.toLowerCase()}`;
}

export function SimulationProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const hasMetaMask = useSyncExternalStore(
    () => () => {},
    () => typeof window !== "undefined" && Boolean(window.ethereum),
    () => false
  );
  const [account, setAccount] = useState<string | null>(null);
  const [chainId, setChainId] = useState<number | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [userBalanceEth, setUserBalanceEth] = useState("0.0000");

  const [masterVaultAddress, setMasterVaultAddressState] = useState<string>(
    DEFAULT_MASTER_VAULT_ADDRESS
  );
  const [masterVaultBalanceEth, setMasterVaultBalanceEth] = useState("0.0000");
  const [ethUsdRate, setEthUsdRate] = useState<number>(2500);
  const [isRefreshingVault, setIsRefreshingVault] = useState(false);

  const [simState, setSimState] = useState<WalletSimulationState>(() =>
    createInitialState(null)
  );
  const [isSubscribingPackageId, setIsSubscribingPackageId] = useState<
    string | null
  >(null);
  const [isCheckingWithdrawal, setIsCheckingWithdrawal] = useState(false);
  const [lastWithdrawalCheck, setLastWithdrawalCheck] =
    useState<WithdrawalCheckResult | null>(null);
  const [xrayMode, setXrayMode] = useState(false);

  const [suspendedAccounts, setSuspendedAccounts] = useState<string[]>([]);
  const [withdrawalRequests, setWithdrawalRequests] = useState<
    WithdrawalRequest[]
  >([]);
  const [withdrawalsPaused, setWithdrawalsPaused] = useState(true);
  const [platformClosed, setPlatformClosed] = useState(false);
  const [isPayingWithdrawalId, setIsPayingWithdrawalId] = useState<
    string | null
  >(null);
  const [dbConnected, setDbConnected] = useState(false);
  const [authUser, setAuthUser] = useState<AuthUserProfile | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [dailyAds, setDailyAds] = useState<MockAd[]>(MOCK_ADS);
  const [networkMode, setNetworkMode] = useState<NetworkMode>("testnet");
  const [networkMeta, setNetworkMeta] = useState({
    chainName: "Sepolia Testnet",
    depositBadge: "الإيداع عبر شبكة Sepolia Testnet فقط",
    tokenSymbol: "ETH",
    explorerUrl: "https://sepolia.etherscan.io",
  });
  const [isCheckingDeposit, setIsCheckingDeposit] = useState(false);
  const [nowMs, setNowMs] = useState(0);

  useEffect(() => {
    queueMicrotask(() => setNowMs(Date.now()));
    const t = setInterval(() => setNowMs(Date.now()), 30000);
    return () => clearInterval(t);
  }, []);

  const activeSubscription = useMemo(() => {
    if (nowMs === 0) return null;
    return (
      simState.subscribedPackages.find((sub) => {
        if (!sub.expiresAt) return false;
        return new Date(sub.expiresAt).getTime() > nowMs;
      }) || null
    );
  }, [nowMs, simState.subscribedPackages]);

  const effectiveDailyAds = useMemo(() => {
    if (!activeSubscription) return dailyAds;
    return dailyAds.map((ad, idx) => ({
      ...ad,
      rewardUsd: computeDynamicAdReward(
        idx,
        dailyAds.length,
        activeSubscription.weeklyPromiseUsd
      ),
    }));
  }, [activeSubscription, dailyAds]);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const isAccountSuspended = useMemo(() => {
    if (authUser && suspendedAccounts.includes(authUser.id.toLowerCase())) {
      return true;
    }
    if (account && suspendedAccounts.includes(account.toLowerCase())) {
      return true;
    }
    return false;
  }, [account, authUser, suspendedAccounts]);

  const isCorrectNetwork = chainId === SEPOLIA_CHAIN_ID;
  const masterVaultBalanceUsd = useMemo(
    () => ethToUsd(parseFloat(masterVaultBalanceEth) || 0, ethUsdRate),
    [masterVaultBalanceEth, ethUsdRate]
  );

  // Fetch live ETH/USD market rate (CoinGecko with Coinbase fallback)
  useEffect(() => {
    let active = true;
    const fetchLiveEthPrice = async () => {
      try {
        const res = await fetch(
          "https://api.coingecko.com/api/v3/simple/price?ids=ethereum&vs_currencies=usd"
        );
        if (res.ok) {
          const data = (await res.json()) as { ethereum?: { usd?: number } };
          if (active && data?.ethereum?.usd) {
            setEthUsdRate(data.ethereum.usd);
            return;
          }
        }
      } catch {
        // Fallback to Coinbase
      }
      try {
        const res = await fetch(
          "https://api.coinbase.com/v2/prices/ETH-USD/spot"
        );
        if (res.ok) {
          const data = (await res.json()) as { data?: { amount?: string } };
          const price = parseFloat(data?.data?.amount || "");
          if (active && price > 0) {
            setEthUsdRate(price);
          }
        }
      } catch {
        // Keep fallback rate
      }
    };

    void fetchLiveEthPrice();
    const timer = setInterval(fetchLiveEthPrice, 60000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  const syncFromServer = useCallback(async () => {
    if (typeof window === "undefined") return;
    try {
      const params = new URLSearchParams();
      if (account) params.set("address", account);
      params.set("ethRate", String(ethUsdRate));
      const refParam = new URLSearchParams(window.location.search).get("ref");
      if (refParam) params.set("ref", refParam);

      const res = await fetch(`/api/wallet?${params.toString()}`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = (await res.json()) as {
        configured: boolean;
        authenticated?: boolean;
        authUser?: AuthUserProfile;
        isSuspended?: boolean;
        adminSettings?: {
          masterVaultAddress: string;
          networkMode?: NetworkMode;
          networkMeta?: {
            chainName: string;
            depositBadge: string;
            tokenSymbol: string;
            explorerUrl: string;
          };
          withdrawalsPaused: boolean;
          platformClosed: boolean;
        };
        withdrawalRequests?: WithdrawalRequest[];
        userState?: WalletSimulationState;
        dailyAds?: MockAd[];
      };

      if (!data.configured) {
        setDbConnected(false);
        setIsAuthLoading(false);
        return;
      }

      setDbConnected(true);

      if (data.adminSettings) {
        if (isAddress(data.adminSettings.masterVaultAddress)) {
          setMasterVaultAddressState(data.adminSettings.masterVaultAddress);
        }
        if (data.adminSettings.networkMode) {
          setNetworkMode(data.adminSettings.networkMode);
        }
        if (data.adminSettings.networkMeta) {
          setNetworkMeta(data.adminSettings.networkMeta);
        }
        setWithdrawalsPaused(data.adminSettings.withdrawalsPaused);
        setPlatformClosed(data.adminSettings.platformClosed);
      }

      if (!data.authenticated || !data.authUser) {
        setAuthUser(null);
        setSimState(createInitialState(null));
        setIsAuthLoading(false);
        return;
      }

      setAuthUser(data.authUser);

      if (data.withdrawalRequests) {
        setWithdrawalRequests(data.withdrawalRequests);
      }

      if (typeof data.isSuspended === "boolean") {
        const userIdLower = data.authUser.id.toLowerCase();
        setSuspendedAccounts((prev) => {
          if (data.isSuspended && !prev.includes(userIdLower)) {
            return [...prev, userIdLower];
          }
          if (!data.isSuspended && prev.includes(userIdLower)) {
            return prev.filter((a) => a !== userIdLower);
          }
          return prev;
        });
      }

      if (data.userState) {
        setSimState(data.userState);
      }
      if (data.dailyAds && data.dailyAds.length > 0) {
        setDailyAds(data.dailyAds);
      }
      setIsAuthLoading(false);
    } catch {
      setIsAuthLoading(false);
    }
  }, [account]);

  useEffect(() => {
    const t = setTimeout(() => {
      void syncFromServer();
    }, 0);
    const interval = setInterval(() => {
      void syncFromServer();
    }, 8000);
    return () => {
      clearTimeout(t);
      clearInterval(interval);
    };
  }, [syncFromServer]);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (type: ToastType, title: string, message: string, txHash?: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, type, title, message, txHash }]);
      setTimeout(() => {
        removeToast(id);
      }, 6500);
    },
    [removeToast]
  );

  // Load saved Master Vault override + admin controls & sync across tabs
  useEffect(() => {
    if (typeof window === "undefined") return;

    const loadAdminData = () => {
      const savedVault = window.localStorage.getItem(
        "manytasks_master_vault_address"
      );
      if (savedVault && isAddress(savedVault)) {
        setMasterVaultAddressState(savedVault);
      }

      try {
        const suspRaw = window.localStorage.getItem(
          "manytasks_suspended_accounts_v1"
        );
        if (suspRaw) setSuspendedAccounts(JSON.parse(suspRaw) as string[]);

        const wdRaw = window.localStorage.getItem("manytasks_withdrawals_v1");
        if (wdRaw)
          setWithdrawalRequests(JSON.parse(wdRaw) as WithdrawalRequest[]);

        const settingsRaw = window.localStorage.getItem(
          "manytasks_admin_settings_v1"
        );
        if (settingsRaw) {
          const parsed = JSON.parse(settingsRaw) as {
            withdrawalsPaused?: boolean;
            platformClosed?: boolean;
          };
          if (typeof parsed.withdrawalsPaused === "boolean") {
            setWithdrawalsPaused(parsed.withdrawalsPaused);
          }
          if (typeof parsed.platformClosed === "boolean") {
            setPlatformClosed(parsed.platformClosed);
          }
        }
      } catch {
        // Ignore corrupted localStorage
      }
    };

    queueMicrotask(loadAdminData);

    const handleStorage = (e: StorageEvent) => {
      if (
        e.key === "manytasks_master_vault_address" ||
        e.key === "manytasks_suspended_accounts_v1" ||
        e.key === "manytasks_withdrawals_v1" ||
        e.key === "manytasks_admin_settings_v1"
      ) {
        loadAdminData();
      }
    };

    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  const setMasterVaultAddress = useCallback(
    (addr: string) => {
      if (!isAddress(addr)) {
        addToast(
          "error",
          "عنوان غير صالح",
          "يرجى إدخال عنوان محفظة إيثريوم صحيح يبدأ بـ 0x."
        );
        return;
      }
      setMasterVaultAddressState(addr);
      if (typeof window !== "undefined") {
        window.localStorage.setItem("manytasks_master_vault_address", addr);
      }
      if (dbConnected) {
        void fetch("/api/admin", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "update_vault",
            masterVaultAddress: addr,
          }),
        }).then(() => syncFromServer());
      }
      addToast(
        "info",
        "تم تحديث المحفظة الأساسية",
        "تم تحديث عنوان محفظة الشركة (Account 1) وسيتم جلب رصيدها الحي."
      );
    },
    [addToast]
  );

  // Load per-wallet state from localStorage whenever account changes
  useEffect(() => {
    if (typeof window === "undefined") return;
    queueMicrotask(() => {
      if (!account) {
        setSimState(createInitialState(null));
        return;
      }
      try {
        const raw = window.localStorage.getItem(getStorageKey(account));
        if (raw) {
          const parsed = JSON.parse(raw) as WalletSimulationState;
          setSimState(parsed);
        } else {
          const fresh = createInitialState(account);
          window.localStorage.setItem(
            getStorageKey(account),
            JSON.stringify(fresh)
          );
          setSimState(fresh);
        }
      } catch {
        setSimState(createInitialState(account));
      }
    });
  }, [account]);

  // Persist simState to localStorage
  const persistState = useCallback(
    (updater: (prev: WalletSimulationState) => WalletSimulationState) => {
      setSimState((prev) => {
        const next = updater(prev);
        if (typeof window !== "undefined" && account) {
          window.localStorage.setItem(
            getStorageKey(account),
            JSON.stringify(next)
          );
        }
        return next;
      });
    },
    [account]
  );

  const refreshUserBalance = useCallback(async (userAddr: string) => {
    if (typeof window === "undefined" || !window.ethereum) return;
    try {
      const provider = new BrowserProvider(window.ethereum);
      const bal = await provider.getBalance(userAddr);
      setUserBalanceEth(parseFloat(formatEther(bal)).toFixed(4));
    } catch {
      // Ignore transient RPC errors
    }
  }, []);

  const refreshVaultBalance = useCallback(async () => {
    if (!isAddress(masterVaultAddress)) return;
    setIsRefreshingVault(true);
    try {
      let balWei: bigint;
      if (
        typeof window !== "undefined" &&
        window.ethereum &&
        chainId === SEPOLIA_CHAIN_ID
      ) {
        const provider = new BrowserProvider(window.ethereum);
        balWei = await provider.getBalance(masterVaultAddress);
      } else {
        const rpcProvider = new JsonRpcProvider(SEPOLIA_RPC_URL);
        balWei = await rpcProvider.getBalance(masterVaultAddress);
      }
      setMasterVaultBalanceEth(parseFloat(formatEther(balWei)).toFixed(5));
    } catch {
      // Fallback to public RPC if MetaMask provider failed
      try {
        const rpcProvider = new JsonRpcProvider(SEPOLIA_RPC_URL);
        const balWei = await rpcProvider.getBalance(masterVaultAddress);
        setMasterVaultBalanceEth(parseFloat(formatEther(balWei)).toFixed(5));
      } catch {
        // Keep previous value
      }
    } finally {
      setIsRefreshingVault(false);
    }
  }, [masterVaultAddress, chainId]);

  useEffect(() => {
    const initialTimer = setTimeout(() => {
      void refreshVaultBalance();
    }, 0);
    const interval = setInterval(() => {
      void refreshVaultBalance();
    }, 20000);
    return () => {
      clearTimeout(initialTimer);
      clearInterval(interval);
    };
  }, [refreshVaultBalance]);

  // Listen to MetaMask account / chain changes
  useEffect(() => {
    if (typeof window === "undefined" || !window.ethereum?.on) return;
    const eth = window.ethereum;

    const handleAccountsChanged = (accountsArg: unknown) => {
      const accounts = accountsArg as string[];
      if (accounts && accounts.length > 0) {
        setAccount(accounts[0]);
        refreshUserBalance(accounts[0]);
      } else {
        setAccount(null);
        setUserBalanceEth("0.0000");
      }
    };

    const handleChainChanged = (chainHexArg: unknown) => {
      const parsed = parseInt(chainHexArg as string, 16);
      setChainId(parsed);
      if (parsed === SEPOLIA_CHAIN_ID) {
        addToast(
          "success",
          "تم التحويل لشبكة Sepolia",
          "أنت الآن متصل بشبكة اختبار Sepolia Testnet."
        );
      } else {
        addToast(
          "warning",
          "شبكة غير مطابقة",
          "يرجى التبديل إلى شبكة اختبار Sepolia Testnet لإجراء التجربة."
        );
      }
      refreshVaultBalance();
    };

    eth.on?.("accountsChanged", handleAccountsChanged);
    eth.on?.("chainChanged", handleChainChanged);

    // Check if already connected silently
    eth
      .request({ method: "eth_accounts" })
      .then((res) => {
        const accounts = res as string[];
        if (accounts && accounts.length > 0) {
          setAccount(accounts[0]);
          refreshUserBalance(accounts[0]);
        }
      })
      .catch(() => {});

    eth
      .request({ method: "eth_chainId" })
      .then((res) => {
        if (typeof res === "string") {
          setChainId(parseInt(res, 16));
        }
      })
      .catch(() => {});

    return () => {
      eth.removeListener?.("accountsChanged", handleAccountsChanged);
      eth.removeListener?.("chainChanged", handleChainChanged);
    };
  }, [addToast, refreshUserBalance, refreshVaultBalance]);

  const switchToSepolia = useCallback(async () => {
    if (typeof window === "undefined" || !window.ethereum) {
      addToast(
        "error",
        "MetaMask غير مثبت",
        "يرجى تثبيت إضافة MetaMask في المتصفح للمتابعة."
      );
      return;
    }
    try {
      await window.ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: SEPOLIA_CHAIN_HEX }],
      });
      setChainId(SEPOLIA_CHAIN_ID);
      addToast(
        "success",
        "تم التبديل بنجاح",
        "تم الاتصال بشبكة Sepolia Testnet."
      );
    } catch (err: unknown) {
      const errorObj = err as { code?: number };
      if (errorObj?.code === 4902) {
        try {
          await window.ethereum.request({
            method: "wallet_addEthereumChain",
            params: [
              {
                chainId: SEPOLIA_CHAIN_HEX,
                chainName: "Sepolia Test Network",
                nativeCurrency: {
                  name: "Sepolia ETH",
                  symbol: "ETH",
                  decimals: 18,
                },
                rpcUrls: [SEPOLIA_RPC_URL],
                blockExplorerUrls: ["https://sepolia.etherscan.io"],
              },
            ],
          });
          setChainId(SEPOLIA_CHAIN_ID);
        } catch {
          addToast(
            "error",
            "فشل إضافة الشبكة",
            "تعذر إضافة شبكة Sepolia إلى MetaMask."
          );
        }
      } else {
        addToast(
          "error",
          "تم إلغاء تبديل الشبكة",
          "يجب استخدام شبكة Sepolia Testnet لإجراء المعاملات التجريبية."
        );
      }
    }
  }, [addToast]);

  const connectWallet = useCallback(async () => {
    if (typeof window === "undefined" || !window.ethereum) {
      addToast(
        "error",
        "إضافة MetaMask غير موجودة",
        "يرجى تثبيت محفظة MetaMask في المتصفح ثم إعادة المحاولة."
      );
      return;
    }
    setIsConnecting(true);
    try {
      const provider = new BrowserProvider(window.ethereum);
      const accounts = (await provider.send("eth_requestAccounts", [])) as string[];
      if (accounts.length > 0) {
        const connected = accounts[0];
        setAccount(connected);
        const network = await provider.getNetwork();
        const currentChain = Number(network.chainId);
        setChainId(currentChain);
        await refreshUserBalance(connected);

        if (currentChain !== SEPOLIA_CHAIN_ID) {
          addToast(
            "warning",
            "شبكة غير صحيحة",
            "تم ربط المحفظة، يرجى التبديل إلى شبكة اختبار Sepolia."
          );
          await switchToSepolia();
        } else {
          addToast(
            "success",
            "تم ربط المحفظة بنجاح",
            `تم توليد محفظتك الاشتراك داخل المنصة المرتبطة بالعنوان ${connected.slice(0, 6)}...${connected.slice(-4)}`
          );
        }
      }
    } catch {
      addToast(
        "error",
        "تم رفض الاتصال",
        "لم يتم السماح بربط محفظة MetaMask."
      );
    } finally {
      setIsConnecting(false);
    }
  }, [addToast, refreshUserBalance, switchToSepolia]);

  const disconnectWallet = useCallback(() => {
    setAccount(null);
    setUserBalanceEth("0.0000");
    setLastWithdrawalCheck(null);
    addToast(
      "info",
      "تم قطع الاتصال",
      "تم تسجيل الخروج من المحفظة في واجهة العرض."
    );
  }, [addToast]);

  const logoutAccount = useCallback(async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Ignore
    }
    setAuthUser(null);
    setSimState(createInitialState(null));
    addToast("info", "تم تسجيل الخروج", "تم تسجيل الخروج من حسابك بنجاح.");
  }, [addToast]);

  const completeAd = useCallback(
    (adId: string, title: string) => {
      if (!account && !authUser) {
        addToast(
          "warning",
          "يرجى تسجيل الدخول أولاً",
          "قم بتسجيل الدخول أو ربط محفظة MetaMask لتسجيل أرباح الإعلانات."
        );
        return;
      }
      if (isAccountSuspended) {
        addToast(
          "error",
          "الحساب معلق",
          "تم تعليق هذا الحساب من قبل الإدارة، يرجى التواصل مع الدعم الفني."
        );
        return;
      }
      const matchedAd = effectiveDailyAds.find((a) => a.id === adId);
      const rewardUsd = matchedAd ? matchedAd.rewardUsd : AD_REWARD_USD;

      const log: ActivityLog = {
        id: `log-${Date.now()}`,
        timestamp: new Date().toISOString(),
        type: "ad",
        title: `مشاهدة إعلان: ${title}`,
        amountUsd: rewardUsd,
        details: "تمت إضافة المكافأة إلى رصيد المحفظة الاشتراك",
      };
      persistState((prev) => {
        if (prev.watchedAdIds.includes(adId)) return prev;
        return {
          ...prev,
          internalBalanceUsd: Number(
            (prev.internalBalanceUsd + rewardUsd).toFixed(2)
          ),
          adRewardsUsd: Number((prev.adRewardsUsd + rewardUsd).toFixed(2)),
          watchedAdIds: [...prev.watchedAdIds, adId],
          logs: [log, ...prev.logs],
        };
      });
      if (dbConnected) {
        void fetch("/api/actions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "complete_ad",
            address: account,
            adId,
            title,
            rewardUsd,
          }),
        }).then(() => syncFromServer());
      }
      addToast(
        "success",
        "تمت إضافة مكافأة الإعلان",
        `تمت إضافة ${formatUsd(rewardUsd)} إلى رصيد محفظتك الاشتراك.`
      );
    },
    [
      account,
      addToast,
      authUser,
      dbConnected,
      effectiveDailyAds,
      isAccountSuspended,
      persistState,
      syncFromServer,
    ]
  );

  const subscribeToPackage = useCallback(
    async (pkg: PackagePlan) => {
      if (activeSubscription) {
        const remaining = formatRemainingTime(activeSubscription.expiresAt);
        addToast(
          "warning",
          "لديك باقة فعّالة حالياً",
          `أنت مشترك بالفعل في (${activeSubscription.packageName}). لا يمكن الاشتراك في باقة جديدة قبل انتهاء المدة المتبقية: ${remaining}.`
        );
        return;
      }
      if (!account && !authUser) {
        addToast(
          "warning",
          "يرجى تسجيل الدخول أولاً",
          "قم بتسجيل الدخول للاشتراك في الباقات."
        );
        return;
      }
      if (isAccountSuspended) {
        addToast(
          "error",
          "الحساب معلق",
          "تم تعليق هذا الحساب من قبل الإدارة ولا يمكنه تنفيذ عمليات جديدة."
        );
        return;
      }
      const subDepositBal = simState.depositBalanceUsd ?? 0;
      if (subDepositBal < pkg.priceUsd) {
        addToast(
          "warning",
          "رصيد المحفظة الاشتراك غير كافٍ",
          `رصيد الإيداع في محفظتك الاشتراك (${formatUsd(subDepositBal)}) أقل من سعر الباقة (${formatUsd(pkg.priceUsd)}). يرجى الإيداع في عنوان محفظتك الاشتراك أولاً.`
        );
        return;
      }

      setIsSubscribingPackageId(pkg.id);
      try {
        if (dbConnected) {
          const res = await fetch("/api/actions", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action: "subscribe_package",
              packageId: pkg.id,
            }),
          });
          if (!res.ok) {
            const errData = (await res.json()) as { error?: string };
            addToast(
              "error",
              "تعذر تفعيل الباقة",
              errData.error || "حدث خطأ أثناء الخصم من الرصيد الداخلي."
            );
            return;
          }
          await syncFromServer();
        } else {
          const nowDate = new Date();
          const expiresDate = new Date(
            nowDate.getTime() + 7 * 24 * 60 * 60 * 1000
          );
          const log: ActivityLog = {
            id: `log-${Date.now()}`,
            timestamp: nowDate.toISOString(),
            type: "package",
            title: `تفعيل باقة: ${pkg.name}`,
            amountUsd: pkg.priceUsd,
            details: `تم خصم ${formatUsd(pkg.priceUsd)} من رصيد المحفظة الاشتراك وتفعيل عائد أسبوعي ${formatUsd(pkg.weeklyPromiseUsd)}`,
          };
          persistState((prev) => ({
            ...prev,
            depositBalanceUsd: Number(
              ((prev.depositBalanceUsd ?? 0) - pkg.priceUsd).toFixed(2)
            ),
            packagePromisesUsd: Number(
              (prev.packagePromisesUsd + pkg.weeklyPromiseUsd).toFixed(2)
            ),
            subscribedPackages: [
              ...prev.subscribedPackages,
              {
                packageId: pkg.id,
                packageName: pkg.name,
                paidUsd: pkg.priceUsd,
                paidEth: `${pkg.priceUsd} USD`,
                weeklyPromiseUsd: pkg.weeklyPromiseUsd,
                txHash: `LEDGER-${Date.now()}`,
                subscribedAt: nowDate.toISOString(),
                expiresAt: expiresDate.toISOString(),
              },
            ],
            logs: [log, ...prev.logs],
          }));
        }

        addToast(
          "success",
          "تم تفعيل الباقة بنجاح!",
          `تم خصم ${formatUsd(pkg.priceUsd)} من رصيد محفظتك الاشتراك وتفعيل العائد الأسبوعي (${formatUsd(pkg.weeklyPromiseUsd)}).`
        );
      } catch {
        addToast(
          "error",
          "تعذر تفعيل الباقة",
          "حدث خطأ غير متوقع أثناء تفعيل الباقة."
        );
      } finally {
        setIsSubscribingPackageId(null);
      }
    },
    [
      account,
      activeSubscription,
      addToast,
      authUser,
      dbConnected,
      isAccountSuspended,
      persistState,
      simState.depositBalanceUsd,
      syncFromServer,
    ]
  );

  const simulateReferral = useCallback(() => {
    if (!account && !authUser) {
      addToast(
        "warning",
        "يرجى تسجيل الدخول أولاً",
        "قم بتسجيل الدخول أو ربط محفظة MetaMask لتسجيل إحالة جديدة."
      );
      return;
    }
    if (isAccountSuspended) {
      addToast(
        "error",
        "الحساب معلق",
        "تم تعليق هذا الحساب من قبل الإدارة."
      );
      return;
    }
    const log: ActivityLog = {
      id: `log-${Date.now()}`,
      timestamp: new Date().toISOString(),
      type: "referral",
      title: "مكافأة إحالة عبر الرابط",
      amountUsd: REFERRAL_BONUS_USD,
      details: "تم تقييد $100 كالتزام رقمي في المحفظة الاشتراك دون تدفق نقدي فعلي",
    };
    if (dbConnected) {
      void fetch("/api/actions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "referral_bonus",
          address: account,
          bonusUsd: REFERRAL_BONUS_USD,
        }),
      }).then(() => syncFromServer());
    }
    persistState((prev) => ({
      ...prev,
      internalBalanceUsd: Number(
        (prev.internalBalanceUsd + REFERRAL_BONUS_USD).toFixed(2)
      ),
      referralBonusesUsd: Number(
        (prev.referralBonusesUsd + REFERRAL_BONUS_USD).toFixed(2)
      ),
      referralCount: prev.referralCount + 1,
      logs: [log, ...prev.logs],
    }));
    addToast(
      "success",
      "تم تسجيل إحالة جديدة",
      `تمت إضافة ${formatUsd(REFERRAL_BONUS_USD)} إلى رصيد محفظتك الاشتراك.`
    );
  }, [account, addToast, persistState]);

  const fillBalanceToThreshold = useCallback(() => {
    if (!account && !authUser) {
      addToast(
        "warning",
        "يرجى تسجيل الدخول أولاً",
        "قم بتسجيل الدخول لتفعيل مكافأة الترحيب."
      );
      return;
    }
    const needed = Math.max(
      0,
      Number((WITHDRAWAL_THRESHOLD_USD - simState.internalBalanceUsd).toFixed(2))
    );
    if (needed === 0) {
      addToast(
        "info",
        "الرصيد وصل للحد المطلوب بالفعل",
        "رصيد محفظتك الاشتراك يبلغ $1,000.00 أو أكثر، يمكنك الضغط على زر السحب الآن."
      );
      return;
    }
    const log: ActivityLog = {
      id: `log-${Date.now()}`,
      timestamp: new Date().toISOString(),
      type: "demo_fill",
      title: "تفعيل مكافأة الترحيب للوصول للحد الأدنى للسحب",
      amountUsd: needed,
      details: "تعبئة سريعة للوصول إلى الحد الأدنى للسحب $1,000.00",
    };
    if (dbConnected) {
      void fetch("/api/actions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "welcome_bonus",
          address: account,
          targetUsd: WITHDRAWAL_THRESHOLD_USD,
        }),
      }).then(() => syncFromServer());
    }
    persistState((prev) => ({
      ...prev,
      internalBalanceUsd: WITHDRAWAL_THRESHOLD_USD,
      demoInjectedUsd: Number((prev.demoInjectedUsd + needed).toFixed(2)),
      logs: [log, ...prev.logs],
    }));
    addToast(
      "info",
      "تمت تعبئة الرصيد إلى $1,000",
      "يمكنك الآن الضغط على «سحب الأرباح إلى محفظتي» لكشف عجز السيولة في المحفظة الأساسية."
    );
  }, [account, addToast, persistState, simState.internalBalanceUsd]);

  const attemptWithdrawal = useCallback(async () => {
    if (!account && !authUser) {
      addToast(
        "warning",
        "يرجى تسجيل الدخول أولاً",
        "قم بتسجيل الدخول أو ربط محفظة MetaMask لطلب السحب."
      );
      return;
    }
    if (isAccountSuspended) {
      addToast(
        "error",
        "الحساب معلق",
        "تم تعليق هذا الحساب من قبل الإدارة ولا يمكنه طلب السحب."
      );
      return;
    }
    if (simState.internalBalanceUsd < WITHDRAWAL_THRESHOLD_USD) {
      addToast(
        "warning",
        "الحد الأدنى للسحب غير مكتمل",
        `يجب الوصول إلى ${formatUsd(WITHDRAWAL_THRESHOLD_USD)} قبل محاولة السحب.`
      );
      return;
    }

    setIsCheckingWithdrawal(true);
    try {
      const rpcProvider = new JsonRpcProvider(SEPOLIA_RPC_URL);
      const balWei = await rpcProvider.getBalance(masterVaultAddress);
      const vaultEthStr = parseFloat(formatEther(balWei)).toFixed(5);
      const vaultUsd = ethToUsd(parseFloat(vaultEthStr) || 0, ethUsdRate);
      const requestedUsd = simState.internalBalanceUsd;
      const shortfall = Math.max(0, Number((requestedUsd - vaultUsd).toFixed(2)));
      const isInsolvent = vaultUsd < requestedUsd;

      setMasterVaultBalanceEth(vaultEthStr);
      setLastWithdrawalCheck({
        attemptedAt: new Date().toISOString(),
        requestedUsd,
        vaultBalanceEth: vaultEthStr,
        vaultBalanceUsd: vaultUsd,
        shortfallUsd: shortfall,
        isInsolvent,
      });

      const log: ActivityLog = {
        id: `log-${Date.now()}`,
        timestamp: new Date().toISOString(),
        type: "withdraw_failed",
        title: "طلب سحب أرباح إلى المحفظة",
        amountUsd: requestedUsd,
        details: "الطلب قيد المراجعة الفنية من قبل بوابة الدفع",
      };

      persistState((prev) => ({
        ...prev,
        logs: [log, ...prev.logs],
      }));

      // Record withdrawal request for Operator Admin Panel
      const newReq: WithdrawalRequest = {
        id: `WD-${Math.floor(1000 + Math.random() * 9000)}`,
        walletAddress: account || authUser?.walletAddress || authUser?.id || "",
        subWalletId: simState.subWalletId,
        amountUsd: requestedUsd,
        status: "pending",
        reason: withdrawalsPaused
          ? "السحب التلقائي متوقف من لوحة الإدارة"
          : "بانتظار مراجعة المشغل",
        createdAt: new Date().toISOString(),
      };
      if (dbConnected) {
        await fetch("/api/actions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "request_withdrawal",
            address: account,
            walletAddress: account || authUser?.walletAddress || "",
            reason: newReq.reason,
          }),
        });
        await syncFromServer();
      }
      setWithdrawalRequests((prev) => {
        const next = [newReq, ...prev];
        if (typeof window !== "undefined") {
          window.localStorage.setItem(
            "manytasks_withdrawals_v1",
            JSON.stringify(next)
          );
        }
        return next;
      });

      addToast(
        "warning",
        "طلب السحب قيد المراجعة",
        `تم تسجيل طلب سحب ${formatUsd(requestedUsd)} (${newReq.id}). بوابة الدفع بانتظار المراجعة اليدوية.`
      );
    } catch {
      addToast(
        "error",
        "تعذر فحص المحفظة الأساسية",
        "حدث خطأ أثناء الاستعلام عن رصيد المحفظة الأساسية على شبكة Sepolia."
      );
    } finally {
      setIsCheckingWithdrawal(false);
    }
  }, [
    account,
    addToast,
    masterVaultAddress,
    persistState,
    simState.internalBalanceUsd,
  ]);

  const clearWithdrawalCheck = useCallback(() => {
    setLastWithdrawalCheck(null);
  }, []);

  const resetSimulation = useCallback(() => {
    if (!account && !authUser) return;
    const fresh = createInitialState(account);
    if (typeof window !== "undefined" && account) {
      window.localStorage.setItem(getStorageKey(account), JSON.stringify(fresh));
    }
    setSimState(fresh);
    setLastWithdrawalCheck(null);
    if (dbConnected) {
      void fetch("/api/actions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reset_wallet", address: account }),
      }).then(() => syncFromServer());
    }
    addToast(
      "info",
      "تمت إعادة ضبط الحساب",
      "تم تصفير بيانات المحفظة الاشتراك لهذا الحساب لبدء عرض جديد."
    );
  }, [account, addToast]);

  const toggleXrayMode = useCallback(() => {
    setXrayMode((prev) => {
      const next = !prev;
      addToast(
        next ? "warning" : "info",
        next
          ? "تم تفعيل وضع كشف العجز المالي (X-Ray)"
          : "العودة إلى واجهة المنصة الاعتيادية",
        next
          ? "تظهر الآن التنبيهات الحمراء التي توضح الفجوة بين الوعود والسيولة المتاحة."
          : "تمت العودة إلى واجهة المنصة القياسية."
      );
      return next;
    });
  }, [addToast]);

  const toggleSuspendAccount = useCallback(
    (addr: string) => {
      const normalized = addr.toLowerCase();
      setSuspendedAccounts((prev) => {
        const exists = prev.includes(normalized);
        const next = exists
          ? prev.filter((a) => a !== normalized)
          : [...prev, normalized];
        if (typeof window !== "undefined") {
          window.localStorage.setItem(
            "manytasks_suspended_accounts_v1",
            JSON.stringify(next)
          );
        }
        addToast(
          exists ? "success" : "warning",
          exists ? "تم تفعيل الحساب" : "تم تعليق الحساب",
          exists
            ? `تم رفع التعليق عن المحفظة ${addr.slice(0, 6)}...${addr.slice(-4)}`
            : `تم تعليق المحفظة ${addr.slice(0, 6)}...${addr.slice(-4)} ومنعها من السحب والمهام.`
        );
        return next;
      });
      if (dbConnected) {
        void fetch("/api/admin", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "toggle_suspend",
            walletAddress: addr,
          }),
        }).then(() => syncFromServer());
      }
    },
    [addToast, dbConnected, syncFromServer]
  );

  const updateWithdrawalStatus = useCallback(
    (
      id: string,
      status: WithdrawalStatus,
      reason?: string,
      txHash?: string
    ) => {
      setWithdrawalRequests((prev) => {
        const next = prev.map((req) =>
          req.id === id
            ? {
                ...req,
                status,
                reason: reason ?? req.reason,
                txHash: txHash ?? req.txHash,
              }
            : req
        );
        if (typeof window !== "undefined") {
          window.localStorage.setItem(
            "manytasks_withdrawals_v1",
            JSON.stringify(next)
          );
        }
        return next;
      });
      if (dbConnected) {
        void fetch("/api/admin", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "update_withdrawal",
            id,
            status,
            reason,
            txHash,
          }),
        }).then(() => syncFromServer());
      }
      addToast(
        status === "approved"
          ? "success"
          : status === "rejected"
          ? "error"
          : "info",
        "تم تحديث حالة السحب",
        `تم تغيير حالة الطلب ${id} إلى: ${
          status === "approved"
            ? "موافق عليه"
            : status === "rejected"
            ? "مرفوض"
            : "قيد المراجعة"
        }`,
        txHash
      );
    },
    [addToast]
  );

  const approveAndPayWithdrawal = useCallback(
    async (req: WithdrawalRequest) => {
      if (typeof window === "undefined" || !window.ethereum) {
        addToast(
          "error",
          "MetaMask غير متاح",
          "يرجى توصيل محفظة الإدارة (Account 1) في MetaMask لإرسال دفعة Test ETH."
        );
        return;
      }
      setIsPayingWithdrawalId(req.id);
      try {
        const provider = new BrowserProvider(window.ethereum);
        await provider.send("eth_requestAccounts", []);
        const signer = await provider.getSigner();
        // Send a small temporary payout (e.g. $5 equivalent = 0.002 Test ETH) as proof of early payout
        const payoutEth = usdToEth(5, ethUsdRate);
        addToast(
          "info",
          "تأكيد الدفع المؤقت في MetaMask",
          `يرجى تأكيد إرسال ${payoutEth} Test ETH إلى ${req.walletAddress.slice(0, 6)}...${req.walletAddress.slice(-4)} كإثبات دفع مؤقت.`
        );
        const tx = await signer.sendTransaction({
          to: req.walletAddress,
          value: parseEther(payoutEth),
        });
        await tx.wait();
        updateWithdrawalStatus(
          req.id,
          "approved",
          `تم تحويل دفعة مؤقتة (${payoutEth} ETH) عبر البلوكتشين`,
          tx.hash
        );
        await refreshVaultBalance();
      } catch {
        addToast(
          "error",
          "تعذر إرسال الدفعة",
          "تم إلغاء المعاملة أو لا يوجد رصيد كافٍ في الحساب المتصل بـ MetaMask."
        );
      } finally {
        setIsPayingWithdrawalId(null);
      }
    },
    [addToast, refreshVaultBalance, updateWithdrawalStatus]
  );

  const toggleWithdrawalsPaused = useCallback(() => {
    setWithdrawalsPaused((prev) => {
      const next = !prev;
      if (typeof window !== "undefined") {
        window.localStorage.setItem(
          "manytasks_admin_settings_v1",
          JSON.stringify({ withdrawalsPaused: next, platformClosed })
        );
      }
      if (dbConnected) {
        void fetch("/api/admin", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "toggle_withdrawals_paused",
            withdrawalsPaused: next,
          }),
        }).then(() => syncFromServer());
      }
      addToast(
        next ? "warning" : "success",
        next ? "تم إيقاف السحب التلقائي" : "تم تفعيل بوابة السحب",
        next
          ? "ستظهر رسالة الصيانة/المراجعة لجميع طلبات السحب."
          : "بوابة السحب متاحة للمراجعة."
      );
      return next;
    });
  }, [addToast, dbConnected, platformClosed, syncFromServer]);

  const togglePlatformClosed = useCallback(() => {
    setPlatformClosed((prev) => {
      const next = !prev;
      if (typeof window !== "undefined") {
        window.localStorage.setItem(
          "manytasks_admin_settings_v1",
          JSON.stringify({ withdrawalsPaused, platformClosed: next })
        );
      }
      if (dbConnected) {
        void fetch("/api/admin", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "toggle_platform_closed",
            platformClosed: next,
          }),
        }).then(() => syncFromServer());
      }
      addToast(
        next ? "error" : "success",
        next ? "تم إغلاق المنصة (Exit Mode)" : "تمت إعادة فتح المنصة",
        next
          ? "تظهر الآن شاشة الصيانة/الإغلاق لجميع المستخدمين."
          : "عادت واجهة المنصة للعمل بشكل طبيعي."
      );
      return next;
    });
  }, [addToast, dbConnected, syncFromServer, withdrawalsPaused]);

  const getAllTrackedUsers = useCallback((): TrackedUserAccount[] => {
    if (typeof window === "undefined") return [];
    const results: TrackedUserAccount[] = [];
    const prefix = "manytasks_sim_v1_";
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (key && key.startsWith(prefix)) {
        const walletAddress = key.slice(prefix.length);
        try {
          const raw = window.localStorage.getItem(key);
          if (raw) {
            const state = JSON.parse(raw) as WalletSimulationState;
            results.push({
              walletAddress,
              state,
              isSuspended: suspendedAccounts.includes(
                walletAddress.toLowerCase()
              ),
            });
          }
        } catch {
          // Skip invalid entries
        }
      }
    }
    return results;
  }, [suspendedAccounts]);

  const toggleNetworkMode = useCallback(
    async (mode: NetworkMode) => {
      setNetworkMode(mode);
      setNetworkMeta(
        mode === "mainnet"
          ? {
              chainName: "BNB Smart Chain (BEP20)",
              depositBadge: "الإيداع عبر شبكة BNB Smart Chain (BEP20) فقط",
              tokenSymbol: "USDT",
              explorerUrl: "https://bscscan.com",
            }
          : {
              chainName: "Sepolia Testnet",
              depositBadge: "الإيداع عبر شبكة Sepolia Testnet فقط",
              tokenSymbol: "ETH",
              explorerUrl: "https://sepolia.etherscan.io",
            }
      );

      if (dbConnected) {
        try {
          await fetch("/api/admin", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action: "toggle_network_mode",
              networkMode: mode,
            }),
          });
          await syncFromServer();
        } catch {
          // Ignore transient error
        }
      }

      addToast(
        "info",
        "تم تغيير وضع الشبكة",
        mode === "mainnet"
          ? "المنصة تعمل الآن على شبكة BNB Smart Chain (BEP20 - USDT)."
          : "المنصة تعمل الآن على شبكة Sepolia Testnet التجريبية."
      );
    },
    [addToast, dbConnected, syncFromServer]
  );

  const checkDepositNow = useCallback(async () => {
    if (!authUser && !account) return;
    setIsCheckingDeposit(true);
    try {
      const res = await fetch("/api/actions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "check_deposit",
          ethRate: ethUsdRate,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          creditedDeltaUsd?: number;
          onchainFormatted?: string;
          tokenSymbol?: string;
        };
        await syncFromServer();
        if (data.creditedDeltaUsd && data.creditedDeltaUsd > 0) {
          addToast(
            "success",
            "تم رصد إيداع جديد!",
            `تمت إضافة ${formatUsd(data.creditedDeltaUsd)} إلى رصيدك الداخلي.`
          );
        } else {
          addToast(
            "info",
            "تم فحص المحفظة",
            `الرصيد المرصود على الشبكة: ${data.onchainFormatted || "0"} ${data.tokenSymbol || networkMeta.tokenSymbol}.`
          );
        }
      }
    } catch {
      addToast(
        "error",
        "تعذر فحص الإيداع",
        "حدث خطأ أثناء الاتصال بالشبكة، يرجى المحاولة لاحقاً."
      );
    } finally {
      setIsCheckingDeposit(false);
    }
  }, [account, addToast, authUser, ethUsdRate, networkMeta.tokenSymbol, syncFromServer]);

  const value: SimulationContextValue = {
    hasMetaMask,
    account,
    chainId,
    isCorrectNetwork,
    isConnecting,
    userBalanceEth,
    masterVaultAddress,
    setMasterVaultAddress,
    masterVaultBalanceEth,
    masterVaultBalanceUsd,
    ethUsdRate,
    isRefreshingVault,
    refreshVaultBalance,
    connectWallet,
    disconnectWallet,
    switchToSepolia,
    simState,
    completeAd,
    subscribeToPackage,
    isSubscribingPackageId,
    simulateReferral,
    fillBalanceToThreshold,
    attemptWithdrawal,
    isCheckingWithdrawal,
    lastWithdrawalCheck,
    clearWithdrawalCheck,
    resetSimulation,
    toasts,
    addToast,
    removeToast,
    xrayMode,
    toggleXrayMode,
    suspendedAccounts,
    isAccountSuspended,
    toggleSuspendAccount,
    withdrawalRequests,
    updateWithdrawalStatus,
    approveAndPayWithdrawal,
    isPayingWithdrawalId,
    withdrawalsPaused,
    toggleWithdrawalsPaused,
    platformClosed,
    togglePlatformClosed,
    getAllTrackedUsers,
    dbConnected,
    syncFromServer,
    authUser,
    isAuthLoading,
    logoutAccount,
    dailyAds: effectiveDailyAds,
    activeSubscription,
    networkMode,
    networkMeta,
    toggleNetworkMode,
    checkDepositNow,
    isCheckingDeposit,
  };

  return (
    <SimulationContext.Provider value={value}>
      {children}
    </SimulationContext.Provider>
  );
}

export function useSimulation() {
  const ctx = useContext(SimulationContext);
  if (!ctx) {
    throw new Error("useSimulation must be used within a SimulationProvider");
  }
  return ctx;
}
