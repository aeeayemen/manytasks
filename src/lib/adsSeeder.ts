export interface AdTemplate {
  title: string;
  description: string;
  highlights: string[];
  imageUrl: string;
  category: string;
  advertiser: string;
  durationSec: number;
  rewardUsd: number;
  iconClass: string;
}

export const AD_TEMPLATES: AdTemplate[] = [
  {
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
    rewardUsd: 0.1,
    iconClass: "fa-solid fa-chart-line",
  },
  {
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
    rewardUsd: 0.1,
    iconClass: "fa-solid fa-mobile-screen-button",
  },
  {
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
    rewardUsd: 0.1,
    iconClass: "fa-solid fa-graduation-cap",
  },
  {
    title: "ساعة المستقبل الذكية Pro X9 — قياس حيوي وشاشة AMOLED",
    description:
      "احصل على متابعة دقيقة لنبض القلب، جودة النوم، ومستوى الأكسجين في الدم مع مقاومة للماء حتى 50 متراً وبطارية تدوم 14 يوماً بشحنة واحدة.",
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
    rewardUsd: 0.1,
    iconClass: "fa-solid fa-clock",
  },
  {
    title: "محفظة VaultCloud السحابية — تشفير مؤسسي لأصولك الرقمية",
    description:
      "أدر أصولك الرقمية عبر شبكات Ethereum وPolygon وArbitrum من واجهة واحدة محمية بمصادقة متعددة العوامل وتوقيع بارد للمعاملات الكبيرة.",
    highlights: [
      "دعم كامل لمعايير الأمان المؤسسي Multi-Sig",
      "مراقبة فورية لتنبيهات الشبكة ورسوم الغاز",
      "نسخ احتياطي مشفر لا يمكن الوصول إليه إلا بمفاتيحك",
    ],
    imageUrl:
      "https://images.unsplash.com/photo-1639762681485-074b7f938ba0?auto=format&fit=crop&w=700&q=80",
    category: "تطبيقات مالية",
    advertiser: "VaultCloud",
    durationSec: 5,
    rewardUsd: 0.1,
    iconClass: "fa-solid fa-shield-halved",
  },
  {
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
    rewardUsd: 0.1,
    iconClass: "fa-solid fa-headphones",
  },
  {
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
    rewardUsd: 0.1,
    iconClass: "fa-solid fa-microchip",
  },
  {
    title: "بطاقة PayWave Global الافتراضية — تسوق دولي بدون قيود",
    description:
      "أصدر بطاقتك الافتراضية خلال دقائق وادفع اشتراكاتك السحابية ومتاجرك العالمية بأسعار صرف شفافة وتحكم كامل في سقف الإنفاق الشهري.",
    highlights: [
      "إصدار فوري للبطاقة وربطها بـ Apple Pay",
      "تجميد وإلغاء التجميد بضغطة زر من التطبيق",
      "إشعارات فورية لكل عملية شراء مع تصنيف المصاريف",
    ],
    imageUrl:
      "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=700&q=80",
    category: "خدمات بنكية",
    advertiser: "PayWave Global",
    durationSec: 5,
    rewardUsd: 0.1,
    iconClass: "fa-solid fa-credit-card",
  },
  {
    title: "تطبيق BudgetWise — نظّم ميزانيتك وادخارك الشهري بذكاء",
    description:
      "تتبع مصاريفك اليومية تلقائياً، حدد أهداف الادخار الشهرية، واحصل على رسوم بيانية واضحة تساعدك على تقليل الهدر المالي بنسبة تصل إلى 25%.",
    highlights: [
      "تصنيف تلقائي للفواتير والمشتريات الشهرية",
      "تذكيرات بمواعيد الفواتير والاشتراكات المتكررة",
      "تصدير التقارير بصيغتي PDF وExcel",
    ],
    imageUrl:
      "https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&w=700&q=80",
    category: "تطبيقات مالية",
    advertiser: "BudgetWise",
    durationSec: 5,
    rewardUsd: 0.1,
    iconClass: "fa-solid fa-wallet",
  },
  {
    title: "منصة رحلاتي بلس — حجوزات طيران وفنادق بخصومات حصرية",
    description:
      "قارن بين مئات شركات الطيران والفنادق الفاخرة حول العالم واحجز رحلتك القادمة بأسعار تنافسية مع مرونة كاملة في التعديل والإلغاء.",
    highlights: [
      "خصم فوري 15% على الحجوزات الفندقية الأولى",
      "دعم فني على مدار الساعة طوال أيام الأسبوع",
      "نقاط ولاء تضاف تلقائياً مع كل حجز",
    ],
    imageUrl:
      "https://images.unsplash.com/photo-1436491865332-7a61a109cc05?auto=format&fit=crop&w=700&q=80",
    category: "سفر وسياحة",
    advertiser: "رحلاتي بلس",
    durationSec: 5,
    rewardUsd: 0.1,
    iconClass: "fa-solid fa-plane-departure",
  },
  {
    title: "استضافة CloudHost Mena — خوادم فائقة السرعة للمشاريع",
    description:
      "انشر تطبيقاتك ومواقعك التجارية على خوادم NVMe فائقة السرعة في مراكز بيانات إقليمية مع شهادة SSL مجانية ونسخ احتياطي يومي.",
    highlights: [
      "وقت تشغيل مضمون بنسبة 99.99% SLA",
      "حماية مدمجة ضد هجمات حجب الخدمة DDoS",
      "لوحة تحكم عربية سهلة لإدارة النطاقات والقواعد",
    ],
    imageUrl:
      "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=700&q=80",
    category: "خدمات سحابية",
    advertiser: "CloudHost Mena",
    durationSec: 5,
    rewardUsd: 0.1,
    iconClass: "fa-solid fa-server",
  },
  {
    title: "أكاديمية CyberShield — دورة الأمن السيبراني وحماية المحافظ",
    description:
      "تعلّم أحدث أساليب الحماية من التصيد الإلكتروني، تأمين الحسابات البنكية والمحافظ الرقمية، وفحص الروابط والعقود الذكية قبل التوقيع.",
    highlights: [
      "محاكاة عملية لاكتشاف محاولات التصيد الاحتيالي",
      "دليل شامل لحماية المفاتيح الخاصة وكلمات المرور",
      "تحديثات مستمرة حول أحدث الثغرات الأمنية",
    ],
    imageUrl:
      "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=700&q=80",
    category: "دورات تدريبية",
    advertiser: "CyberShield Academy",
    durationSec: 5,
    rewardUsd: 0.1,
    iconClass: "fa-solid fa-lock",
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
): [
  string,
  string,
  string,
  string,
  string,
  string,
  number,
  number,
  string,
  string
][] {
  const rows: [
    string,
    string,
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
        tpl.description,
        tpl.imageUrl,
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
