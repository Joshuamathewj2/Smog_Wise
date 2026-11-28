/**
 * Sticky application header displaying live telemetry status, last-updated time, and refresh action.
 */

"use client";

import React from "react";
import { Info, Menu, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { PillBadge } from "@/components/ui/Chip";

export interface TopbarProps {
  lastUpdatedLabel: string;
  isFallback?: boolean;
  refreshing: boolean;
  onRefresh: () => void;
  onOpenMobileMenu: () => void;
  onInfoClick: () => void;
}

/**
 * Sticky application header displaying live telemetry status, last-updated time, and refresh action.
 */
export const Topbar = React.memo(function Topbar({
  lastUpdatedLabel,
  isFallback = false,
  refreshing,
  onRefresh,
  onOpenMobileMenu,
  onInfoClick,
}: TopbarProps) {
  return (
    <header aria-label="Application header" className="sticky top-0 z-20 border-b border-border bg-surface">
      <div className="flex h-16 w-full max-w-[1400px] items-center justify-between gap-4 px-4 sm:px-6 md:px-8">
        {/* Left: Mobile drawer button + Page Title + Live Pill + Subtitle */}
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            aria-label="Open navigation menu"
            onClick={onOpenMobileMenu}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-control border border-border bg-surface text-ink-secondary hover:bg-surface-subtle hover:text-ink md:hidden"
          >
            <Menu className="h-5 w-5" strokeWidth={1.75} />
          </button>

          <div className="flex min-w-0 flex-wrap items-center gap-2.5">
            <span className="truncate text-base font-semibold text-ink sm:text-[17px]">
              Dashboard
            </span>

            {isFallback ? (
              <PillBadge tone="warning" dot>
                Fallback Snapshot
              </PillBadge>
            ) : (
              <PillBadge tone="success" dot>
                Live
              </PillBadge>
            )}

            <span className="hidden text-[13px] text-ink-secondary lg:inline">
              Real-time AQI · Powered by Open-Meteo
            </span>
          </div>
        </div>

        {/* Right: Info Icon + Last Updated + Bordered Square Refresh Button */}
        <div className="flex shrink-0 items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            aria-label="About data sources and deterministic methodology"
            title="Data sources & methodology"
            onClick={onInfoClick}
            className="inline-flex h-10 w-10 items-center justify-center rounded-control text-ink-secondary transition-colors hover:bg-surface-subtle hover:text-ink"
          >
            <Info className="h-4 w-4" strokeWidth={1.75} />
          </button>

          <span className="tabular-nums hidden text-[13px] text-ink-secondary sm:inline">
            Last updated: <strong className="font-medium text-ink">{lastUpdatedLabel}</strong>
          </span>

          <Button
            variant="secondary"
            size="icon"
            onClick={onRefresh}
            disabled={refreshing}
            aria-label="Refresh air quality data"
            title="Refresh air quality data"
          >
            <RefreshCw
              className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
              strokeWidth={1.75}
            />
          </Button>
        </div>
      </div>
    </header>
  );
});
