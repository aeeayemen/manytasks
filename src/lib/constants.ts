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

/**
 * Distributes the active package's weekly target across 7 days * N daily ads
 * so that completing all daily tasks over 7 days reaches the exact package promise.
 */
export function computeDynamicAdReward(
  adIndex: number,
  totalDailyAds: number,
  weeklyPromiseUsd: number
): number {
  if (!weeklyPromiseUsd || weeklyPromiseUsd <= 0 || totalDailyAds <= 0) {
    return AD_REWARD_USD;
  }
  const weeklyTotalCents = Math.round(weeklyPromiseUsd * 100);
  const totalWeeklyAds = totalDailyAds * 7;
  const baseCents = Math.floor(weeklyTotalCents / totalWeeklyAds);
  const remainderWeeklyCents = weeklyTotalCents % totalWeeklyAds;
  // Spread remainder across the first `Math.ceil(remainderWeeklyCents / 7)` slots
  const extraSlotsPerDay = Math.ceil(remainderWeeklyCents / 7);
  const cents = adIndex < extraSlotsPerDay ? baseCents + 1 : baseCents;
  return Number((cents / 100).toFixed(2));
}

export function formatRemainingTime(
  expiresAtIso: string,
  lang: "ar" | "en" = "ar"
): string {
  const diffMs = new Date(expiresAtIso).getTime() - Date.now();
  if (diffMs <= 0) return lang === "en" ? "Expired" : "منتهية";
  const totalMinutes = Math.floor(diffMs / 60000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const mins = totalMinutes % 60;
  if (lang === "en") {
    if (days > 0) return `${days}d ${hours}h`;
    if (hours > 0) return `${hours}h ${mins}m`;
    return `${mins}m`;
  }
  if (days > 0) {
    return `${days} يوم و ${hours} ساعة`;
  }
  if (hours > 0) {
    return `${hours} ساعة و ${mins} دقيقة`;
  }
  return `${mins} دقيقة`;
}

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
      "شارة مستثمر ذهبي داخل المنصة",
    ],
    accentColor: "amber",
  },
];

export const PACKAGES_EN: PackagePlan[] = [
  {
    id: "basic",
    name: "Basic Plan",
    priceUsd: 7,
    weeklyPromiseUsd: 150,
    clickMultiplier: "1x",
    referralBonusLabel: "$100 / referral",
    isPopular: false,
    badge: "Entry Tier",
    description:
      "A quick start that unlocks weekly ad-watching tasks with a $150/week projected return.",
    features: [
      "Instant access to weekly ad tasks",
      "Projected weekly return of $150.00",
      "$100 direct referral bonus per friend",
      "Live earnings & activity dashboard",
    ],
    accentColor: "sky",
  },
  {
    id: "advanced",
    name: "Advanced Plan",
    priceUsd: 25,
    weeklyPromiseUsd: 450,
    clickMultiplier: "2.5x",
    referralBonusLabel: "$150 / referral",
    isPopular: true,
    badge: "Most Popular",
    description:
      "Mid-tier plan engineered for higher daily task rewards and accelerated weekly returns.",
    features: [
      "Priority access to daily ad campaigns",
      "Projected weekly return of $450.00",
      "2.5x click multiplier & tier bonuses",
      "24/7 VIP priority support",
    ],
    accentColor: "emerald",
  },
  {
    id: "gold",
    name: "Golden VIP Plan",
    priceUsd: 50,
    weeklyPromiseUsd: 900,
    clickMultiplier: "5x",
    referralBonusLabel: "$250 / referral",
    isPopular: false,
    badge: "VIP - Highest Yield",
    description:
      "Our highest tier offering maximum daily task payouts and rapid threshold progress.",
    features: [
      "Unlock all exclusive & daily campaigns",
      "Projected weekly return of $900.00",
      "5x click multiplier for fast $1,000 reach",
      "Golden Investor badge on your account",
    ],
    accentColor: "amber",
  },
];

export function getPackages(lang: "ar" | "en"): PackagePlan[] {
  return lang === "en" ? PACKAGES_EN : PACKAGES;
}

export const MOCK_ADS: MockAd[] = [
  {
    id: "ad-1",
    title: "منصة التداول المؤسسي GulfTrade Pro — حسابات بدون عمولة",
    description:
      "اكتشف منصة التداول الأكثر تطوراً في الشرق الأوسط لتداول الأسهم العالمية والعملات الرقمية بفروق أسعار تبدأ من 0.0 نقطة وتنفيذ فوري للأوامر.",
    highlights: [
      "تنفيذ فوري للأوامر خلال أقل من 15 مللي ثانية",
      "أدوات تحليل فني احترافية ورسوم بيانية مباشرة",
      "حماية متقدمة للأرصدة وتقارير ضريبية جاهزة",
    ],
    imageUrl:
      "https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?auto=format&fit=crop&w=700&q=80",
    category: "منصات مالية",
    advertiser: "GulfTrade Pro",
    durationSec: 5,
    rewardUsd: AD_REWARD_USD,
    iconClass: "fa-solid fa-chart-line",
  },
  {
    id: "ad-2",
    title: "تطبيق StepRewards الذكي — حوّل نشاطك اليومي إلى نقاط مكافآت",
    description:
      "سجّل خطواتك اليومية وتمارينك الرياضية واحصل على نقاط قابلة للاستبدال ببطاقات التسوق العالمية والاشتراكات الرقمية مباشرة من هاتفك.",
    highlights: [
      "متوافق مع ساعات Apple Watch وSamsung Galaxy Watch",
      "تحديات أسبوعية بمكافآت مضاعفة للمشتركين",
      "استبدال فوري للنقاط عبر أكثر من 120 متجراً",
    ],
    imageUrl:
      "https://images.unsplash.com/photo-1576243345690-4e4b79b63288?auto=format&fit=crop&w=700&q=80",
    category: "تطبيقات هواتف",
    advertiser: "StepRewards",
    durationSec: 5,
    rewardUsd: AD_REWARD_USD,
    iconClass: "fa-solid fa-mobile-screen-button",
  },
  {
    id: "ad-3",
    title: "ساعة المستقبل الذكية Pro X9 — قياس حيوي وشاشة AMOLED",
    description:
      "احصل على متابعة دقيقة لنبض القلب، جودة النوم، ومستوى الأكسجين في الدم مع مقاومة للماء حتى 50 متراً وبطارية تدوم 14 يوماً.",
    highlights: [
      "شاشة AMOLED عالية السطوع مقاس 1.43 بوصة",
      "دعم الرد على المكالمات والإشعارات باللغة العربية",
      "ضمان استبدال لمدة عامين وشحن مجاني",
    ],
    imageUrl:
      "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=700&q=80",
    category: "منتجات تقنية",
    advertiser: "متجر المستقبل",
    durationSec: 5,
    rewardUsd: AD_REWARD_USD,
    iconClass: "fa-solid fa-clock",
  },
  {
    id: "ad-4",
    title: "منصة AlphaQuant AI — تحليلات ذكية للأسواق والمؤشرات",
    description:
      "استخدم نماذج الذكاء الاصطناعي لقراءة تدفقات السيولة وتنبيهات الأسعار في الأسواق العالمية، مع تقارير يومية موجزة تساعدك على اتخاذ قرارات مدروسة.",
    highlights: [
      "تغطية لحظية لأكثر من 500 أصل مالي وعملة رقمية",
      "تنبيهات مخصصة عبر البريد الإلكتروني والهاتف",
      "لوحة متابعة سهلة الاستخدام للمبتدئين والمحترفين",
    ],
    imageUrl:
      "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=700&q=80",
    category: "منصات رقمية",
    advertiser: "AlphaQuant AI",
    durationSec: 5,
    rewardUsd: AD_REWARD_USD,
    iconClass: "fa-solid fa-microchip",
  },
  {
    id: "ad-5",
    title: "أكاديمية مسار الريادة — الدبلوم العملي في التجارة الإلكترونية",
    description:
      "تعلّم بناء متجر إلكتروني متكامل من الصفر، إدارة سلاسل الإمداد، وإطلاق حملات إعلانية مربحة على منصات التواصل الاجتماعي بإشراف خبراء السوق.",
    highlights: [
      "أكثر من 45 درساً تطبيقياً ودراسات حالة واقعية",
      "شهادة إتمام معتمدة وقوالب جاهزة لإدارة المتاجر",
      "دعم واستشارات أسبوعية لمشاريع المتدربين",
    ],
    imageUrl:
      "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=700&q=80",
    category: "دورات تدريبية",
    advertiser: "مسار الريادة",
    durationSec: 5,
    rewardUsd: AD_REWARD_USD,
    iconClass: "fa-solid fa-graduation-cap",
  },
  {
    id: "ad-6",
    title: "سماعات صوتيات بلس Studio ANC — عزل ضوضاء احترافي",
    description:
      "استمتع بنقاء صوت فائق أثناء العمل والسفر بفضل تقنية العزل النشط للضوضاء حتى 45 ديسيبل مع ميكروفونات مدمجة لمكالمات واضحة تماماً.",
    highlights: [
      "تشغيل متواصل حتى 40 ساعة مع علبة الشحن",
      "اتصال مزدوج بالهاتف والكمبيوتر في آنٍ واحد",
      "تصميم مريح وخفيف الوزن للاستخدام الطويل",
    ],
    imageUrl:
      "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=700&q=80",
    category: "منتجات تقنية",
    advertiser: "صوتيات بلس",
    durationSec: 5,
    rewardUsd: AD_REWARD_USD,
    iconClass: "fa-solid fa-headphones",
  },
];

export const MOCK_ADS_EN: MockAd[] = [
  {
    id: "ad-1",
    title: "GulfTrade Pro Institutional Trading — Zero-Commission Accounts",
    description:
      "Discover the Middle East's advanced trading platform for global equities and digital assets with spreads from 0.0 pips and instant execution.",
    highlights: [
      "Sub-15ms ultra-low latency order execution",
      "Professional charting & technical analysis suite",
      "Advanced balance protection & ready tax reports",
    ],
    imageUrl:
      "https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?auto=format&fit=crop&w=700&q=80",
    category: "Fintech",
    advertiser: "GulfTrade Pro",
    durationSec: 5,
    rewardUsd: AD_REWARD_USD,
    iconClass: "fa-solid fa-chart-line",
  },
  {
    id: "ad-2",
    title: "StepRewards Smart App — Turn Daily Steps into Gift Cards",
    description:
      "Track your daily steps and workouts to earn redeemable points for global shopping gift cards and digital subscriptions right from your phone.",
    highlights: [
      "Compatible with Apple Watch & Samsung Galaxy Watch",
      "Weekly fitness challenges with double rewards",
      "Instant redemption across 120+ global stores",
    ],
    imageUrl:
      "https://images.unsplash.com/photo-1576243345690-4e4b79b63288?auto=format&fit=crop&w=700&q=80",
    category: "Mobile Apps",
    advertiser: "StepRewards",
    durationSec: 5,
    rewardUsd: AD_REWARD_USD,
    iconClass: "fa-solid fa-mobile-screen-button",
  },
  {
    id: "ad-3",
    title: "Future Watch Pro X9 — Biometrics & AMOLED Display",
    description:
      "Monitor heart rate, sleep quality, and blood oxygen levels with 50m water resistance and a 14-day battery life.",
    highlights: [
      "1.43-inch high-brightness AMOLED display",
      "Smart call & notification replies on your wrist",
      "2-year replacement warranty & free shipping",
    ],
    imageUrl:
      "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=700&q=80",
    category: "Tech Gadgets",
    advertiser: "Future Store",
    durationSec: 5,
    rewardUsd: AD_REWARD_USD,
    iconClass: "fa-solid fa-clock",
  },
  {
    id: "ad-4",
    title: "AlphaQuant AI — Smart Market & Liquidity Analytics",
    description:
      "Leverage AI models to track global liquidity flows and price alerts with concise daily market briefs.",
    highlights: [
      "Real-time coverage of 500+ assets & crypto pairs",
      "Custom email & mobile price alert triggers",
      "Intuitive dashboard for beginners and pros",
    ],
    imageUrl:
      "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=700&q=80",
    category: "Digital Platforms",
    advertiser: "AlphaQuant AI",
    durationSec: 5,
    rewardUsd: AD_REWARD_USD,
    iconClass: "fa-solid fa-microchip",
  },
  {
    id: "ad-5",
    title: "Masar Leadership Academy — Practical E-Commerce Diploma",
    description:
      "Learn how to build a complete online store from scratch, manage supply chains, and launch high-ROI social ad campaigns.",
    highlights: [
      "45+ hands-on lessons & real-world case studies",
      "Verified certificate & ready-to-use store templates",
      "Weekly mentorship sessions for enrolled students",
    ],
    imageUrl:
      "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=700&q=80",
    category: "Online Courses",
    advertiser: "Masar Academy",
    durationSec: 5,
    rewardUsd: AD_REWARD_USD,
    iconClass: "fa-solid fa-graduation-cap",
  },
  {
    id: "ad-6",
    title: "Studio ANC Headphones — Pro Active Noise Cancellation",
    description:
      "Experience crystal-clear audio during work and travel with 45dB active noise cancellation and built-in studio mics.",
    highlights: [
      "Up to 40 hours continuous playback with charging case",
      "Dual-device Bluetooth pairing (phone + laptop)",
      "Lightweight ergonomic cushions for all-day wear",
    ],
    imageUrl:
      "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=700&q=80",
    category: "Tech Gadgets",
    advertiser: "AudioPlus",
    durationSec: 5,
    rewardUsd: AD_REWARD_USD,
    iconClass: "fa-solid fa-headphones",
  },
];

export function getMockAds(lang: "ar" | "en"): MockAd[] {
  return lang === "en" ? MOCK_ADS_EN : MOCK_ADS;
}
