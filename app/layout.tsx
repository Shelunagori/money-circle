import type { Metadata, Viewport } from "next";
import { Lora, Work_Sans } from "next/font/google";
import "./globals.css";

const lora = Lora({ subsets: ["latin"], style: ["normal", "italic"], variable: "--font-lora" });
const workSans = Work_Sans({ subsets: ["latin"], variable: "--font-work-sans" });

export const metadata: Metadata = {
  title: "Money Circle · unofficial POC",
  description: "Unofficial proof-of-concept with synthetic data. Not affiliated with Mary & Pip.",
};
export const viewport: Viewport = { themeColor: "#1a2d1f", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${lora.variable} ${workSans.variable}`}>
      <body>{children}</body>
    </html>
  );
}
