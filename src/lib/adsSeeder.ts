export interface AdTemplate {
  title: string;
  category: string;
  advertiser: string;
  durationSec: number;
  rewardUsd: number;
  iconClass: string;
}

export const AD_TEMPLATES: AdTemplate[] = [
  {
    title: "منصة تداول العملات الرقمية - باقة الترحيب للمبتدئين",
    category: "منصات مالية",
    advertiser: "GulfTrade Pro",
    durationSec: 5,
    rewardUsd: 0.1,
    iconClass: "fa-solid fa-chart-line",
  },
  {
    title: "تطبيق خطواتي - مكافآت يومية على المشي واللياقة",
    category: "تطبيقات هواتف",
    advertiser: "StepRewards",
    durationSec: 5,
    rewardUsd: 0.1,
    iconClass: "fa-solid fa-mobile-screen-button",
  },
  {
    title: "أكاديمية التجارة الإلكترونية - دورة المتاجر الذكية",
    category: "دورات تدريبية",
    advertiser: "مسار الريادة",
    durationSec: 5,
    rewardUsd: 0.1,
    iconClass: "fa-solid fa-graduation-cap",
  },
  {
    title: "ساعة ذكية برو X9 - عروض موسم التقنية",
    category: "منتجات تقنية",
    advertiser: "متجر المستقبل",
    durationSec: 5,
    rewardUsd: 0.1,
    iconClass: "fa-solid fa-clock",
  },
  {
    title: "محفظة سحابية متعددة الشبكات لحفظ الأصول الرقمية",
    category: "تطبيقات مالية",
    advertiser: "VaultCloud",
    durationSec: 5,
    rewardUsd: 0.1,
    iconClass: "fa-solid fa-shield-halved",
  },
  {
    title: "سماعات لاسلكية عازلة للضوضاء - إصدار 2026",
    category: "منتجات تقنية",
    advertiser: "صوتيات بلس",
    durationSec: 5,
    rewardUsd: 0.1,
    iconClass: "fa-solid fa-headphones",
  },
  {
    title: "أداة تحليل الأسواق بالذكاء الاصطناعي للمستثمرين",
    category: "منصات رقمية",
    advertiser: "AlphaQuant AI",
    durationSec: 5,
    rewardUsd: 0.1,
    iconClass: "fa-solid fa-microchip",
  },
  {
    title: "بطاقة الدفع الافتراضية للتسوق العالمي بدون رسوم",
    category: "خدمات بنكية",
    advertiser: "PayWave Global",
    durationSec: 5,
    rewardUsd: 0.1,
    iconClass: "fa-solid fa-credit-card",
  },
  {
    title: "تطبيق إدارة المصاريف الشخصية والميزانية الشهرية",
    category: "تطبيقات مالية",
    advertiser: "BudgetWise",
    durationSec: 5,
    rewardUsd: 0.1,
    iconClass: "fa-solid fa-wallet",
  },
  {
    title: "منصة حجز تذاكر السفر والفنادق بخصم فوري 15%",
    category: "سفر وسياحة",
    advertiser: "رحلاتي بلس",
    durationSec: 5,
    rewardUsd: 0.1,
    iconClass: "fa-solid fa-plane-departure",
  },
  {
    title: "برنامج استضافة المواقع السريع للمشاريع الناشئة",
    category: "خدمات سحابية",
    advertiser: "CloudHost Mena",
    durationSec: 5,
    rewardUsd: 0.1,
    iconClass: "fa-solid fa-server",
  },
  {
    title: "دورة الأمن السيبراني وحماية المحافظ الرقمية",
    category: "دورات تدريبية",
    advertiser: "CyberShield Academy",
    durationSec: 5,
    rewardUsd: 0.1,
    iconClass: "fa-solid fa-lock",
  },
  {
    title: "متجر الأجهزة اللوحية واللابتوب - تخفيضات نهاية الأسبوع",
    category: "منتجات تقنية",
    advertiser: "TechZone",
    durationSec: 5,
    rewardUsd: 0.1,
    iconClass: "fa-solid fa-laptop",
  },
  {
    title: "تطبيق توصيل الطلبات السريع - كود خصم للمستخدمين الجدد",
    category: "تطبيقات هواتف",
    advertiser: "QuickDrop",
    durationSec: 5,
    rewardUsd: 0.1,
    iconClass: "fa-solid fa-cart-shopping",
  },
  {
    title: "منصة التصميم السريع بالذكاء الاصطناعي للشركات",
    category: "منصات رقمية",
    advertiser: "DesignFlow",
    durationSec: 5,
    rewardUsd: 0.1,
    iconClass: "fa-solid fa-wand-magic-sparkles",
  },
  {
    title: "خدمة الدفع الإلكتروني للمتاجر وروابط الفواتير",
    category: "خدمات بنكية",
    advertiser: "MenaPay",
    durationSec: 5,
    rewardUsd: 0.1,
    iconClass: "fa-solid fa-receipt",
  },
  {
    title: "تطبيق تعلم اللغة الإنجليزية للأعمال في 10 دقائق يومياً",
    category: "دورات تدريبية",
    advertiser: "FluentBiz",
    durationSec: 5,
    rewardUsd: 0.1,
    iconClass: "fa-solid fa-language",
  },
  {
    title: "منصة تخزين الملفات السحابي الآمن للشركات",
    category: "خدمات سحابية",
    advertiser: "SafeDrive Pro",
    durationSec: 5,
    rewardUsd: 0.1,
    iconClass: "fa-solid fa-cloud",
  },
];

export function formatDateYmd(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function buildScheduledAdsRows(
  startDate: Date,
  daysCount: number = 365,
  adsPerDay: number = 6
): [string, string, string, string, number, number, string, string][] {
  const rows: [
    string,
    string,
    string,
    string,
    number,
    number,
    string,
    string
  ][] = [];

  for (let dayIdx = 0; dayIdx < daysCount; dayIdx++) {
    const d = new Date(
      Date.UTC(
        startDate.getUTCFullYear(),
        startDate.getUTCMonth(),
        startDate.getUTCDate() + dayIdx
      )
    );
    const dateStr = formatDateYmd(d);

    for (let slot = 0; slot < adsPerDay; slot++) {
      const tpl =
        AD_TEMPLATES[(dayIdx * adsPerDay + slot) % AD_TEMPLATES.length];
      const id = `ad-${dateStr}-${slot + 1}`;
      rows.push([
        id,
        tpl.title,
        tpl.category,
        tpl.advertiser,
        tpl.durationSec,
        tpl.rewardUsd,
        tpl.iconClass,
        dateStr,
      ]);
    }
  }

  return rows;
}
