import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "SmogWise — Air Quality Intelligence & Family Smog Plan",
  description:
    "Turn live local AQI into a personalized daily smog plan — outdoor windows, indoor air hacks, and low-emission swaps backed by a deterministic Impact Engine.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="min-h-screen bg-page font-sans text-ink antialiased selection:bg-success-bg selection:text-success-text">
        {children}
      </body>
    </html>
  );
}
