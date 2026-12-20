import type { Metadata, Viewport } from "next";
import { Cairo, Inter } from "next/font/google";
import "@fortawesome/fontawesome-free/css/all.min.css";
import "./globals.css";
import { PwaManager } from "@/components/PwaManager";
import { PreferencesProvider } from "@/context/PreferencesContext";

const cairo = Cairo({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-cairo",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "نوفا باي (NovaPay) | لوحة العوائد والمحفظة الرقمية",
  description:
    "منصة نوفا باي للعوائد الرقمية ومكافآت الإعلانات الذكية عبر شبكة Web3.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "نوفا باي",
  },
};

export const viewport: Viewport = {
  themeColor: "#0F172A",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ar"
      dir="rtl"
      className={`${cairo.variable} ${inter.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col bg-[#F8FAFC] text-[#0F172A] font-sans selection:bg-[#2563EB]/15 selection:text-[#0F172A]">
        <PreferencesProvider>
          {children}
          <PwaManager />
        </PreferencesProvider>
      </body>
    </html>
  );
}
