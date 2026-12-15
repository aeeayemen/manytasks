import type { Metadata } from "next";
import { IBM_Plex_Sans_Arabic } from "next/font/google";
import "@fortawesome/fontawesome-free/css/all.min.css";
import "./globals.css";

const ibmArabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-ibm-arabic",
});

export const metadata: Metadata = {
  title: "نوفا باي (NovaPay) | لوحة العوائد والمحفظة الرقمية",
  description:
    "منصة نوفا باي للعوائد الرقمية ومكافآت الإعلانات الذكية عبر شبكة Web3.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ar"
      dir="rtl"
      className={`${ibmArabic.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#F8FAFC] text-[#0F172A] font-sans selection:bg-[#2563EB]/15 selection:text-[#0F172A]">
        {children}
      </body>
    </html>
  );
}
