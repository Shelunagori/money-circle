import type { Metadata, Viewport } from "next";
import { Fraunces } from "next/font/google";
import "./globals.css";

// Headings: a high-contrast variable serif (optical size follows font size). Body uses the system font stack.
const fraunces = Fraunces({ subsets: ["latin"], style: ["normal", "italic"], axes: ["opsz"], variable: "--font-fraunces" });

export const metadata: Metadata = {
  title: "Money Circle · unofficial POC",
  description: "Unofficial proof-of-concept with synthetic data. Not affiliated with Mary & Pip.",
};
export const viewport: Viewport = { themeColor: "#1a2d1f", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={fraunces.variable}>
      <body>{children}</body>
    </html>
  );
}
