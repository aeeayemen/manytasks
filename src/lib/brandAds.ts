export interface BrandCampaign {
  id: string;
  brandName: string;
  tagline: string;
  headline: string;
  description: string;
  ctaText: string;
  ctaUrl: string;
  imageUrl: string;
  accentColor: string;
  monogram: string;
}

export const GLOBAL_BRAND_ADS: BrandCampaign[] = [
  {
    id: "nike-air-2026",
    brandName: "Nike",
    tagline: "Just Do It",
    headline: "حذاء Nike Air Max Pulse — الجيل الجديد من الأداء",
    description:
      "تصميم هوائي متطور يمنحك ثباتاً فائقاً وراحة طوال اليوم في التمرين والتنقل اليومي. متوفر الآن بإصدار محدود.",
    ctaText: "اكتشف المزيد",
    ctaUrl: "https://www.nike.com",
    imageUrl:
      "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80",
    accentColor: "#111827",
    monogram: "NK",
  },
  {
    id: "apple-macbook-pro",
    brandName: "Apple",
    tagline: "Think Different",
    headline: "MacBook Pro بمعالج M4 — قوة استثنائية للمحترفين",
    description:
      "بطارية تدوم حتى 22 ساعة وشاشة Liquid Retina XDR فائقة السطوع لتسريع أعمال التصميم والبرمجة والتحليل المالي.",
    ctaText: "اكتشف المزيد",
    ctaUrl: "https://www.apple.com",
    imageUrl:
      "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=800&q=80",
    accentColor: "#0F172A",
    monogram: "AP",
  },
  {
    id: "samsung-galaxy-ultra",
    brandName: "Samsung",
    tagline: "Galaxy AI",
    headline: "Galaxy S25 Ultra — ذكاء اصطناعي متكامل في جيبك",
    description:
      "كاميرا بدقة 200 ميجابكسل مع ترجمة فورية للمكالمات ومعالج فائق السرعة لتجربة إنتاجية وترفيه بلا حدود.",
    ctaText: "تسوق الآن",
    ctaUrl: "https://www.samsung.com",
    imageUrl:
      "https://images.unsplash.com/photo-1610945415295-d9bbf067e59c?auto=format&fit=crop&w=800&q=80",
    accentColor: "#1D4ED8",
    monogram: "SM",
  },
  {
    id: "microsoft-surface",
    brandName: "Microsoft",
    tagline: "Copilot+ PC",
    headline: "Microsoft Surface Laptop — إنتاجية مدعومة بالذكاء الاصطناعي",
    description:
      "أداء سحابي متكامل مع Microsoft 365 وأمان مؤسسي متقدم لإدارة المشاريع والبيانات من أي مكان.",
    ctaText: "اكتشف المزيد",
    ctaUrl: "https://www.microsoft.com",
    imageUrl:
      "https://images.unsplash.com/photo-1593642632559-0c6d3fc62b89?auto=format&fit=crop&w=800&q=80",
    accentColor: "#0369A1",
    monogram: "MS",
  },
  {
    id: "zara-collection",
    brandName: "Zara",
    tagline: "New Collection",
    headline: "تشكيلة Zara الرسمية 2026 — أناقة عصرية لكل يوم",
    description:
      "اكتشف أحدث التصاميم الأوروبية بخامات فاخرة تجمع بين البساطة والفخامة لإطلالة العمل والمناسبات.",
    ctaText: "تصفح التشكيلة",
    ctaUrl: "https://www.zara.com",
    imageUrl:
      "https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=800&q=80",
    accentColor: "#1E293B",
    monogram: "ZR",
  },
  {
    id: "adidas-ultraboost",
    brandName: "Adidas",
    tagline: "Impossible Is Nothing",
    headline: "Adidas Ultraboost Light — خفة ومرونة فائقة",
    description:
      "تقنية التوسيد الأحدث لامتصاص الصدمات ومنحك طاقة متجددة في كل خطوة داخل النادي أو خارجه.",
    ctaText: "اكتشف المزيد",
    ctaUrl: "https://www.adidas.com",
    imageUrl:
      "https://images.unsplash.com/photo-1556906781-9a412961c28c?auto=format&fit=crop&w=800&q=80",
    accentColor: "#0F172A",
    monogram: "AD",
  },
];

export const GLOBAL_BRAND_ADS_EN: BrandCampaign[] = [
  {
    id: "nike-air-2026",
    brandName: "Nike",
    tagline: "Just Do It",
    headline: "Nike Air Max Pulse — Next-Generation Performance",
    description:
      "Engineered air cushioning delivers superior stability and all-day comfort for training and daily commutes. Limited edition available now.",
    ctaText: "Explore More",
    ctaUrl: "https://www.nike.com",
    imageUrl:
      "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80",
    accentColor: "#111827",
    monogram: "NK",
  },
  {
    id: "apple-macbook-pro",
    brandName: "Apple",
    tagline: "Think Different",
    headline: "MacBook Pro with M4 — Extraordinary Pro Power",
    description:
      "Up to 22 hours of battery life and a brilliant Liquid Retina XDR display built for design, engineering, and financial analysis.",
    ctaText: "Learn More",
    ctaUrl: "https://www.apple.com",
    imageUrl:
      "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=800&q=80",
    accentColor: "#0F172A",
    monogram: "AP",
  },
  {
    id: "samsung-galaxy-ultra",
    brandName: "Samsung",
    tagline: "Galaxy AI",
    headline: "Galaxy S25 Ultra — Integrated AI in Your Pocket",
    description:
      "200MP pro-grade camera with real-time call translation and flagship speed for limitless productivity and entertainment.",
    ctaText: "Shop Now",
    ctaUrl: "https://www.samsung.com",
    imageUrl:
      "https://images.unsplash.com/photo-1610945415295-d9bbf067e59c?auto=format&fit=crop&w=800&q=80",
    accentColor: "#1D4ED8",
    monogram: "SM",
  },
  {
    id: "microsoft-surface",
    brandName: "Microsoft",
    tagline: "Copilot+ PC",
    headline: "Microsoft Surface Laptop — AI-Powered Productivity",
    description:
      "Seamless cloud performance with Microsoft 365 and enterprise-grade security to manage projects and data anywhere.",
    ctaText: "Discover More",
    ctaUrl: "https://www.microsoft.com",
    imageUrl:
      "https://images.unsplash.com/photo-1593642632559-0c6d3fc62b89?auto=format&fit=crop&w=800&q=80",
    accentColor: "#0369A1",
    monogram: "MS",
  },
  {
    id: "zara-collection",
    brandName: "Zara",
    tagline: "New Collection",
    headline: "Zara Formal Collection 2026 — Modern Everyday Elegance",
    description:
      "Discover the latest European tailoring crafted with premium fabrics for business and formal occasions.",
    ctaText: "Browse Collection",
    ctaUrl: "https://www.zara.com",
    imageUrl:
      "https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=800&q=80",
    accentColor: "#1E293B",
    monogram: "ZR",
  },
  {
    id: "adidas-ultraboost",
    brandName: "Adidas",
    tagline: "Impossible Is Nothing",
    headline: "Adidas Ultraboost Light — Ultra-Light Responsiveness",
    description:
      "Next-gen cushioning absorbs impact and returns energy with every stride, inside the gym or on the street.",
    ctaText: "Explore More",
    ctaUrl: "https://www.adidas.com",
    imageUrl:
      "https://images.unsplash.com/photo-1556906781-9a412961c28c?auto=format&fit=crop&w=800&q=80",
    accentColor: "#0F172A",
    monogram: "AD",
  },
];

export function getGlobalBrandAds(lang: "ar" | "en"): BrandCampaign[] {
  return lang === "en" ? GLOBAL_BRAND_ADS_EN : GLOBAL_BRAND_ADS;
}
