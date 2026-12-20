import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "نوفا باي (NovaPay) | لوحة العوائد والمحفظة الرقمية",
    short_name: "نوفا باي",
    description:
      "منصة نوفا باي للعوائد الرقمية ومكافآت الإعلانات الذكية عبر شبكة Web3.",
    start_url: "/",
    display: "standalone",
    orientation: "portrait-primary",
    background_color: "#F8FAFC",
    theme_color: "#0F172A",
    dir: "rtl",
    lang: "ar",
    icons: [
      {
        src: "/api/pwa-icon?size=192",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/api/pwa-icon?size=512",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/api/pwa-icon?size=512",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
