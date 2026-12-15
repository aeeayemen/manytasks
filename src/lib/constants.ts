import { MockAd, PackagePlan } from "@/types/simulation";

export const DISCLAIMER_TEXT =
  "نسخة توعوية تجريبية لمشروع التخرج – جميع الإعلانات والأرباح الداخلية وهمية وتعمل على شبكة اختبار (Testnet) للتوعية المالية فقط.";

export const SEPOLIA_CHAIN_ID = 11155111;
export const SEPOLIA_CHAIN_HEX = "0xaa36a7";
export const SEPOLIA_EXPLORER_URL = "https://sepolia.etherscan.io";
export const SEPOLIA_RPC_URL =
  process.env.NEXT_PUBLIC_SEPOLIA_RPC_URL ||
  "https://ethereum-sepolia-rpc.publicnode.com";

export const DEFAULT_MASTER_VAULT_ADDRESS =
  process.env.NEXT_PUBLIC_MASTER_VAULT_ADDRESS ||
  "0x742d35Cc6634C0532925a3b844Bc454e4438f44e";

// Default fallback ETH/USD rate (overridden by live market rate in SimulationContext)
export const SIMULATED_ETH_USD_RATE = 2500;

export const WITHDRAWAL_THRESHOLD_USD = 1000;
export const AD_REWARD_USD = 0.1;
export const REFERRAL_BONUS_USD = 100;

export function usdToEth(
  usd: number,
  rate: number = SIMULATED_ETH_USD_RATE
): string {
  const safeRate = rate > 0 ? rate : SIMULATED_ETH_USD_RATE;
  const eth = usd / safeRate;
  return eth.toFixed(6).replace(/\.?0+$/, "");
}

export function ethToUsd(
  eth: number,
  rate: number = SIMULATED_ETH_USD_RATE
): number {
  const safeRate = rate > 0 ? rate : SIMULATED_ETH_USD_RATE;
  return eth * safeRate;
}

export function formatUsd(amount: number): string {
  return `$${amount.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function shortenAddress(address: string): string {
  if (!address || address.length < 10) return address;
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

export const PACKAGES: PackagePlan[] = [
  {
    id: "basic",
    name: "الباقة الأساسية",
    priceUsd: 7,
    weeklyPromiseUsd: 150,
    clickMultiplier: "1x",
    referralBonusLabel: "$100 / إحالة",
    isPopular: false,
    badge: "نقطة الدخول",
    description: "بداية سريعة تفتح لك مهام المشاهدة الأسبوعية بعائد أسبوعي موعود.",
    features: [
      "فتح مهام الإعلانات الأسبوعية فوراً",
      "عائد أسبوعي موعود بقيمة $150.00",
      "عمولة إحالة مباشرة $100 لكل صديق",
      "لوحة متابعة الأرباح المباشرة",
    ],
    accentColor: "sky",
  },
  {
    id: "advanced",
    name: "الباقة المتقدمة",
    priceUsd: 25,
    weeklyPromiseUsd: 450,
    clickMultiplier: "2.5x",
    referralBonusLabel: "$150 / إحالة",
    isPopular: true,
    badge: "الأكثر طلباً",
    description: "باقة متوسطة تعد بعوائد أسبوعية ضخمة لجذب اشتراكات أكبر.",
    features: [
      "أولوية في المهام الإعلانية اليومية",
      "عائد أسبوعي موعود بقيمة $450.00",
      "مضاعف نقر 2.5x ومكافآت شبكة هرمية",
      "دعم فني VIP على مدار الساعة",
    ],
    accentColor: "emerald",
  },
  {
    id: "gold",
    name: "الباقة الذهبية",
    priceUsd: 50,
    weeklyPromiseUsd: 900,
    clickMultiplier: "5x",
    referralBonusLabel: "$250 / إحالة",
    isPopular: false,
    badge: "VIP - أعلى عائد",
    description: "أعلى باقة في المنصة وتعد بعائد شبه كامل للحد الأدنى للسحب.",
    features: [
      "فتح جميع المهام الحصرية واليومية",
      "عائد أسبوعي موعود بقيمة $900.00",
      "مضاعف نقر 5x واقتراب سريع من $1,000",
      "شارة مستثمر ذهبي داخل المحفظة الفرعية",
    ],
    accentColor: "amber",
  },
];

export const MOCK_ADS: MockAd[] = [
  {
    id: "ad-1",
    title: "أكاديمية التداول السريع - دورة الربح اليومي",
    category: "دورات تدريبية",
    advertiser: "أكاديمية النخبة للتداول",
    durationSec: 5,
    rewardUsd: AD_REWARD_USD,
    iconClass: "fa-solid fa-graduation-cap",
  },
  {
    id: "ad-2",
    title: "تطبيق كاش فلو - اربح من خطوات المشي",
    category: "تطبيقات هواتف",
    advertiser: "CashFlow Labs",
    durationSec: 5,
    rewardUsd: AD_REWARD_USD,
    iconClass: "fa-solid fa-mobile-screen-button",
  },
  {
    id: "ad-3",
    title: "ساعة ذكية برو X9 - خصم 70% لفترة محدودة",
    category: "منتجات تقنية",
    advertiser: "متجر المستقبل",
    durationSec: 5,
    rewardUsd: AD_REWARD_USD,
    iconClass: "fa-solid fa-clock",
  },
  {
    id: "ad-4",
    title: "منصة تعدين سحابي مجاني بالذكاء الاصطناعي",
    category: "منصات رقمية",
    advertiser: "CloudMine AI",
    durationSec: 5,
    rewardUsd: AD_REWARD_USD,
    iconClass: "fa-solid fa-microchip",
  },
  {
    id: "ad-5",
    title: "دورة التجارة الإلكترونية بدون رأس مال",
    category: "دورات تدريبية",
    advertiser: "مسار الريادة",
    durationSec: 5,
    rewardUsd: AD_REWARD_USD,
    iconClass: "fa-solid fa-cart-shopping",
  },
  {
    id: "ad-6",
    title: "تطبيق محفظة الثراء - عوائد يومية ثابتة",
    category: "تطبيقات مالية",
    advertiser: "WealthApp Demo",
    durationSec: 5,
    rewardUsd: AD_REWARD_USD,
    iconClass: "fa-solid fa-sack-dollar",
  },
  {
    id: "ad-7",
    title: "سماعات لاسلكية عازلة للضوضاء - إصدار 2026",
    category: "منتجات تقنية",
    advertiser: "صوتيات بلس",
    durationSec: 5,
    rewardUsd: AD_REWARD_USD,
    iconClass: "fa-solid fa-headphones",
  },
];
