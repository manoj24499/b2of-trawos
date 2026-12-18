import type { Metadata, Viewport } from "next";
import { Nunito } from "next/font/google";
import "./globals.css";

const nunito = Nunito({ subsets: ["latin"], weight: ["500", "600", "700", "800"], variable: "--font-nunito" });

export const metadata: Metadata = {
  title: "Little Scholars",
  description: "Study camp registration, check-in and check-out",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#5b35d5" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={nunito.variable}>
      <body>{children}</body>
    </html>
  );
}
