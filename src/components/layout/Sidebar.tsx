/**
 * Responsive navigation sidebar (desktop fixed rail, mobile slide-over drawer, and bottom tabs).
 */

"use client";

import React, { useEffect } from "react";
import {
  ArrowLeftRight,
  BarChart3,
  Bell,
  LayoutDashboard,
  Leaf,
  type LucideIcon,
  Settings,
  Users,
  X,
} from "lucide-react";

export type NavSectionId =
  | "dashboard"
  | "forecast"
  | "compare-cities"
  | "family-plan"
  | "alerts"
  | "settings";

export interface NavItemConfig {
  id: NavSectionId;
  label: string;
  shortLabel: string;
  icon: LucideIcon;
}

export const PRIMARY_NAV_ITEMS: NavItemConfig[] = [
  { id: "dashboard", label: "Dashboard", shortLabel: "Dashboard", icon: LayoutDashboard },
  { id: "forecast", label: "Forecast", shortLabel: "Forecast", icon: BarChart3 },
  { id: "compare-cities", label: "Compare Cities", shortLabel: "Compare", icon: ArrowLeftRight },
  { id: "family-plan", label: "Family Plan", shortLabel: "Plan", icon: Users },
  { id: "alerts", label: "Alerts", shortLabel: "Alerts", icon: Bell },
];

export const SETTINGS_NAV_ITEM: NavItemConfig = {
  id: "settings",
  label: "Settings",
  shortLabel: "Settings",
  icon: Settings,
};

export interface SidebarProps {
  activeSection: NavSectionId;
  onNavigate: (id: NavSectionId) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

/**
 * Responsive navigation sidebar (desktop fixed rail, mobile slide-over drawer, and bottom tabs).
 */
export const Sidebar = React.memo(function Sidebar({
  activeSection,
  onNavigate,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseMobile();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen, onCloseMobile]);
  const renderNavButton = (item: NavItemConfig, forceExpanded = false) => {
    const Icon = item.icon;
    const active = activeSection === item.id;
    return (
      <button
        key={item.id}
        type="button"
        title={item.label}
        aria-label={item.label}
        aria-current={active ? "page" : undefined}
        onClick={() => {
          onNavigate(item.id);
          onCloseMobile();
        }}
        className={`flex h-11 w-full items-center gap-3 rounded-tile px-3 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 ${
          forceExpanded ? "justify-start" : "justify-center xl:justify-start"
        } ${
          active
            ? "bg-primary text-white font-semibold"
            : "text-[#9FB3C8] hover:bg-sidebar-hover hover:text-white"
        }`}
      >
        <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
        <span className={forceExpanded ? "inline" : "hidden xl:inline"}>{item.label}</span>
      </button>
    );
  };

  return (
    <>
      {/* Desktop & Tablet Fixed Left Sidebar (72px at 768–1279px, 252px at ≥1280px) */}
      <aside
        aria-label="Primary navigation"
        className="fixed inset-y-0 left-0 z-30 hidden flex-col border-r border-white/[0.06] bg-sidebar md:flex md:w-[72px] xl:w-[252px]"
      >
        {/* Top Brand Block */}
        <div className="flex h-16 items-center gap-3 border-b border-white/[0.08] px-4 xl:px-5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-primary text-white">
            <Leaf className="h-[18px] w-[18px]" strokeWidth={1.75} />
          </div>
          <div className="hidden min-w-0 xl:block">
            <div className="truncate text-[16px] font-semibold leading-tight tracking-tight text-white">
              SmogWise
            </div>
            <div className="truncate text-xs text-[#9FB3C8]">Air Quality Intelligence</div>
          </div>
        </div>

        {/* Main Nav Items */}
        <nav aria-label="Desktop sections" className="flex-1 space-y-1.5 px-3 py-5">
          {PRIMARY_NAV_ITEMS.map((item) => renderNavButton(item, false))}
        </nav>

        {/* Bottom Divider + Settings */}
        <div className="border-t border-white/10 p-3">
          {renderNavButton(SETTINGS_NAV_ITEM, false)}
        </div>
      </aside>

      {/* Mobile Slide-Over Drawer (<768px) */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <div
            aria-hidden="true"
            onClick={onCloseMobile}
            className="fixed inset-0 bg-ink/50"
          />
          <div className="relative z-10 flex w-[260px] max-w-[82vw] flex-col bg-sidebar">
            <div className="flex h-16 items-center justify-between border-b border-white/[0.08] px-5">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-primary text-white">
                  <Leaf className="h-[18px] w-[18px]" strokeWidth={1.75} />
                </div>
                <div>
                  <div className="text-[16px] font-semibold leading-tight text-white">
                    SmogWise
                  </div>
                  <div className="text-xs text-[#9FB3C8]">Air Quality Intelligence</div>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={onCloseMobile}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#9FB3C8] hover:bg-sidebar-hover hover:text-white"
              >
                <X className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>

            <nav aria-label="Mobile drawer sections" className="flex-1 space-y-1.5 px-3 py-5">
              {PRIMARY_NAV_ITEMS.map((item) => renderNavButton(item, true))}
            </nav>

            <div className="border-t border-white/10 p-3">
              {renderNavButton(SETTINGS_NAV_ITEM, true)}
            </div>
          </div>
        </div>
      )}

      {/* Mobile Bottom Tab Bar (<768px) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-border bg-surface px-1 py-1.5 md:hidden"
      >
        {PRIMARY_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-current={active ? "page" : undefined}
              className={`flex flex-1 flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 text-[11px] font-medium transition-colors ${
                active ? "text-primary font-semibold" : "text-ink-secondary hover:text-ink"
              }`}
            >
              <Icon className="h-4 w-4" strokeWidth={1.75} />
              <span>{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
});
