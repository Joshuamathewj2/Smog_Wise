/**
 * Primary application shell composing Sidebar, Topbar, <main id="main-content">, and footer.
 */

"use client";

import React, { useCallback, useEffect, useState } from "react";
import { type NavSectionId, Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";

const SECTION_IDS: NavSectionId[] = [
  "dashboard",
  "forecast",
  "compare-cities",
  "family-plan",
  "alerts",
  "settings",
];

interface AppShellProps {
  lastUpdatedLabel: string;
  isFallback?: boolean;
  refreshing: boolean;
  onRefresh: () => void;
  children: React.ReactNode;
}

export function AppShell({
  lastUpdatedLabel,
  isFallback = false,
  refreshing,
  onRefresh,
  children,
}: AppShellProps) {
  const [activeSection, setActiveSection] = useState<NavSectionId>("dashboard");
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNavigate = useCallback((id: NavSectionId) => {
    setActiveSection(id);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      const scrollY = window.scrollY + 140;
      let current: NavSectionId = "dashboard";
      for (const id of SECTION_IDS) {
        const el = document.getElementById(id);
        if (el && el.offsetTop <= scrollY) {
          current = id;
        }
      }
      setActiveSection(current);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <div className="min-h-screen bg-page text-ink">
      <Sidebar
        activeSection={activeSection}
        onNavigate={handleNavigate}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex min-h-screen flex-col md:pl-[72px] xl:pl-[252px]">
        <Topbar
          lastUpdatedLabel={lastUpdatedLabel}
          isFallback={isFallback}
          refreshing={refreshing}
          onRefresh={onRefresh}
          onOpenMobileMenu={() => setMobileOpen(true)}
          onInfoClick={() => handleNavigate("settings")}
        />

        <main
          id="main-content"
          tabIndex={-1}
          className="w-full max-w-[1400px] flex-1 space-y-6 px-4 py-6 pb-24 focus:outline-none sm:px-6 md:px-8 md:py-8 md:pb-8"
        >
          {children}
        </main>

        <footer
          aria-label="SmogWise footer"
          className="w-full max-w-[1400px] border-t border-border px-4 py-4 pb-24 text-xs text-ink-secondary sm:px-6 md:px-8 md:pb-6"
        >
          SmogWise · Informational air-quality guidance only (not medical advice) · Open-Meteo AQ +
          UK DEFRA &amp; US EPA deterministic math.
        </footer>
      </div>
    </div>
  );
}
