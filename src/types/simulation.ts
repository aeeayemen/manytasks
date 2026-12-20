export type ActivityType =
  | "ad"
  | "package"
  | "referral"
  | "demo_fill"
  | "withdraw_failed";

export interface ActivityLog {
  id: string;
  timestamp: string;
  type: ActivityType;
  title: string;
  amountUsd: number;
  txHash?: string;
  details?: string;
}

export interface SubscribedPackage {
  packageId: string;
  packageName: string;
  paidUsd: number;
  paidEth: string;
  weeklyPromiseUsd: number;
  txHash: string;
  subscribedAt: string;
  expiresAt: string;
}

export interface WalletSimulationState {
  subWalletId: string;
  depositBalanceUsd?: number;
  internalBalanceUsd: number;
  adRewardsUsd: number;
  packagePromisesUsd: number;
  referralBonusesUsd: number;
  demoInjectedUsd: number;
  watchedAdIds: string[];
  subscribedPackages: SubscribedPackage[];
  referralCount: number;
  logs: ActivityLog[];
}

export interface PackagePlan {
  id: string;
  name: string;
  priceUsd: number;
  weeklyPromiseUsd: number;
  clickMultiplier: string;
  referralBonusLabel: string;
  isPopular?: boolean;
  badge: string;
  description: string;
  features: string[];
  accentColor: "sky" | "amber" | "emerald";
}

export interface MockAd {
  id: string;
  title: string;
  description?: string;
  highlights?: string[];
  imageUrl?: string;
  category: string;
  advertiser: string;
  durationSec: number;
  rewardUsd: number;
  iconClass: string;
}

export type ToastType = "success" | "error" | "warning" | "info";

export interface ToastMessage {
  id: string;
  type: ToastType;
  title: string;
  message: string;
  txHash?: string;
}

export interface WithdrawalCheckResult {
  attemptedAt: string;
  requestedUsd: number;
  vaultBalanceEth: string;
  vaultBalanceUsd: number;
  shortfallUsd: number;
  isInsolvent: boolean;
}

export type WithdrawalStatus = "pending" | "approved" | "rejected";

export interface WithdrawalRequest {
  id: string;
  walletAddress: string;
  subWalletId: string;
  amountUsd: number;
  status: WithdrawalStatus;
  reason?: string;
  txHash?: string;
  createdAt: string;
}

export type NetworkMode = "testnet" | "mainnet";

export interface AuthUserProfile {
  id: string;
  fullName: string;
  email: string;
  phone?: string | null;
  subWalletId: string;
  walletAddress?: string | null;
}

export interface TrackedUserAccount {
  walletAddress: string;
  authUser?: AuthUserProfile;
  state: WalletSimulationState;
  isSuspended: boolean;
  onchainBalanceNative?: string;
  onchainBalanceUsd?: number;
}

