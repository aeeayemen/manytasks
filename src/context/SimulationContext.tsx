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
  ethToUsd,
  formatUsd,
  usdToEth,
} from "@/lib/constants";
import {
  ActivityLog,
  AuthUserProfile,
  MockAd,
  PackagePlan,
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
            `تم توليد محفظتك الفرعية داخل المنصة المرتبطة بالعنوان ${connected.slice(0, 6)}...${connected.slice(-4)}`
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
      const log: ActivityLog = {
        id: `log-${Date.now()}`,
        timestamp: new Date().toISOString(),
        type: "ad",
        title: `مشاهدة إعلان: ${title}`,
        amountUsd: AD_REWARD_USD,
        details: "تمت إضافة المكافأة إلى رصيد المحفظة الفرعية",
      };
      persistState((prev) => {
        if (prev.watchedAdIds.includes(adId)) return prev;
        return {
          ...prev,
          internalBalanceUsd: Number(
            (prev.internalBalanceUsd + AD_REWARD_USD).toFixed(2)
          ),
          adRewardsUsd: Number((prev.adRewardsUsd + AD_REWARD_USD).toFixed(2)),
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
            rewardUsd: AD_REWARD_USD,
          }),
        }).then(() => syncFromServer());
      }
      addToast(
        "success",
        "تمت إضافة مكافأة الإعلان",
        `تمت إضافة ${formatUsd(AD_REWARD_USD)} إلى رصيد محفظتك الفرعية.`
      );
    },
    [account, addToast, isAccountSuspended, persistState]
  );

  const subscribeToPackage = useCallback(
    async (pkg: PackagePlan) => {
      if (!account || typeof window === "undefined" || !window.ethereum) {
        addToast(
          "warning",
          "المحفظة غير متصلة",
          "يرجى ربط محفظة MetaMask (حساب المستخدم) قبل الاشتراك."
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
      if (!isCorrectNetwork) {
        addToast(
          "warning",
          "يرجى التبديل لشبكة Sepolia",
          "المعاملات التجريبية تعمل فقط على شبكة Sepolia Testnet."
        );
        await switchToSepolia();
        return;
      }
      if (!isAddress(masterVaultAddress)) {
        addToast(
          "error",
          "عنوان المحفظة الأساسية غير صالح",
          "يرجى التحقق من عنوان المحفظة الأساسية للشركة."
        );
        return;
      }
      if (account.toLowerCase() === masterVaultAddress.toLowerCase()) {
        addToast(
          "warning",
          "نفس الحساب",
          "أنت متصل حالياً بحساب المحفظة الأساسية (Account 1). يرجى التبديل إلى حساب المستخدم (Account 2) لإتمام الدفع."
        );
      }

      const ethAmount = usdToEth(pkg.priceUsd, ethUsdRate);
      setIsSubscribingPackageId(pkg.id);

      try {
        addToast(
          "info",
          "تأكيد المعاملة في MetaMask",
          `يرجى الموافقة على تحويل ${ethAmount} Test ETH (${formatUsd(pkg.priceUsd)}) إلى المحفظة الأساسية للشركة.`
        );

        const provider = new BrowserProvider(window.ethereum);
        const signer = await provider.getSigner();

        const tx = await signer.sendTransaction({
          to: masterVaultAddress,
          value: parseEther(ethAmount),
        });

        addToast(
          "info",
          "جاري تأكيد التحويل على الشبكة...",
          "تم إرسال المعاملة إلى شبكة Sepolia، بانتظار التأكيد.",
          tx.hash
        );

        await tx.wait();

        const log: ActivityLog = {
          id: `log-${Date.now()}`,
          timestamp: new Date().toISOString(),
          type: "package",
          title: `اشتراك فعلي: ${pkg.name}`,
          amountUsd: pkg.weeklyPromiseUsd,
          txHash: tx.hash,
          details: `تم تحويل ${ethAmount} ETH (${formatUsd(pkg.priceUsd)}) فعلياً للمحفظة الأساسية مقابل وعد بعائد أسبوعي ${formatUsd(pkg.weeklyPromiseUsd)}`,
        };

        if (dbConnected) {
          await fetch("/api/actions", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action: "subscribe_package",
              address: account,
              packageId: pkg.id,
              packageName: pkg.name,
              paidUsd: pkg.priceUsd,
              paidEth: ethAmount,
              weeklyPromiseUsd: pkg.weeklyPromiseUsd,
              txHash: tx.hash,
            }),
          });
          await syncFromServer();
        }

        persistState((prev) => ({
          ...prev,
          packagePromisesUsd: Number(
            (prev.packagePromisesUsd + pkg.weeklyPromiseUsd).toFixed(2)
          ),
          subscribedPackages: [
            ...prev.subscribedPackages,
            {
              packageId: pkg.id,
              packageName: pkg.name,
              paidUsd: pkg.priceUsd,
              paidEth: ethAmount,
              weeklyPromiseUsd: pkg.weeklyPromiseUsd,
              txHash: tx.hash,
              subscribedAt: new Date().toISOString(),
            },
          ],
          logs: [log, ...prev.logs],
        }));

        await Promise.all([refreshUserBalance(account), refreshVaultBalance()]);

        addToast(
          "success",
          "تم تأكيد الاشتراك على البلوكتشين!",
          `وصلت ${ethAmount} ETH إلى المحفظة الأساسية، وتم تفعيل العائد الأسبوعي بقيمة ${formatUsd(pkg.weeklyPromiseUsd)}.`,
          tx.hash
        );
      } catch (err: unknown) {
        const message =
          err instanceof Error && err.message.includes("user rejected")
            ? "تم إلغاء المعاملة من قبل المستخدم في MetaMask."
            : "تعذر إتمام التحويل على شبكة Sepolia. تأكد من توفر رصيد Test ETH كافٍ للغاز.";
        addToast("error", "فشلت معاملة الاشتراك", message);
      } finally {
        setIsSubscribingPackageId(null);
      }
    },
    [
      account,
      addToast,
      isCorrectNetwork,
      masterVaultAddress,
      persistState,
      refreshUserBalance,
      refreshVaultBalance,
      switchToSepolia,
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
      details: "تم تقييد $100 كالتزام رقمي في المحفظة الفرعية دون تدفق نقدي فعلي",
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
      `تمت إضافة ${formatUsd(REFERRAL_BONUS_USD)} إلى رصيد محفظتك الفرعية.`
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
        "رصيد محفظتك الفرعية يبلغ $1,000.00 أو أكثر، يمكنك الضغط على زر السحب الآن."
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
      "تم تصفير بيانات المحفظة الفرعية لهذا الحساب لبدء عرض جديد."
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
    dailyAds,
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
