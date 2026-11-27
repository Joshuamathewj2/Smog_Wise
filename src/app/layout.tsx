import type { Metadata } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "SmogWise — GenAI Daily Smog Co-Pilot for Families & Communities",
  description:
    "Turn live local AQI into a personalized daily smog plan — outdoor windows, indoor air hacks, and low-emission swaps backed by a deterministic Impact Engine.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${plusJakarta.variable} ${jetbrainsMono.variable}`}>
      <body className="min-h-screen bg-[#f5f8f6] text-slate-900 antialiased selection:bg-emerald-100 selection:text-emerald-950">
        {children}
      </body>
    </html>
  );
}
