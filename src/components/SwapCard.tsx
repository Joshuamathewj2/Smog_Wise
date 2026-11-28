/**
 * Interactive swap card showing deterministic CO2/PM2.5/INR metrics and expandable formula math.
 */

"use client";

import React, { useState } from "react";
import { CheckCircle2, ChevronDown, ChevronUp, Info } from "lucide-react";
import type { SwapOption } from "@/types";
import { Button } from "./ui/Button";
import { PillBadge } from "./ui/Chip";

export interface SwapCardProps {
  swap: SwapOption;
  active: boolean;
  onToggle: () => void;
}

/**
 * Renders a toggleable low-emission swap with an expandable "How we calculate" formula drawer.
 */
export const SwapCard = React.memo(function SwapCard({ swap, active, onToggle }: SwapCardProps) {
  const [showMath, setShowMath] = useState(false);

  return (
    <div
      className={`mt-4 rounded-tile border p-4 transition-colors duration-150 ${
        active ? "border-primary bg-success-bg/50" : "border-border bg-surface-subtle"
      }`}
    >
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wide text-ink">
              {swap.from} → {swap.to}
            </span>
            <span className="text-xs text-ink-secondary">· {swap.label}</span>
          </div>

          <div className="tabular-nums flex flex-wrap gap-2 text-xs">
            {swap.impact.co2SavedKg > 0 && (
              <PillBadge tone="success">−{swap.impact.co2SavedKg} kg CO₂</PillBadge>
            )}
            {swap.impact.pm25AvoidedUg > 0 && (
              <PillBadge tone="neutral">
                −{swap.impact.pm25AvoidedUg} µg PM2.5
                {swap.impact.outdoorMinSaved > 0 ? ` (−${swap.impact.outdoorMinSaved} min)` : ""}
              </PillBadge>
            )}
            {swap.impact.moneySavedInr > 0 && (
              <PillBadge tone="success">Saves ₹{swap.impact.moneySavedInr}/day</PillBadge>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => setShowMath((s) => !s)}
            aria-expanded={showMath}
            aria-controls={`formula-${swap.id}`}
            aria-label={`How we calculate: ${swap.label}`}
          >
            <Info className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
            <span>How we calculate</span>
            {showMath ? (
              <ChevronUp className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
            )}
          </Button>

          <Button
            type="button"
            role="switch"
            aria-checked={active}
            aria-label={`${active ? "Disable" : "Enable"} swap: ${swap.label}`}
            variant={active ? "primary" : "secondary"}
            size="sm"
            onClick={onToggle}
          >
            <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span>{active ? "Swap Active" : "Try This Swap"}</span>
          </Button>
        </div>
      </div>

      {showMath && (
        <div
          id={`formula-${swap.id}`}
          className="mt-3.5 space-y-2.5 rounded-tile border border-border bg-surface p-4 text-xs text-ink-secondary"
        >
          <p className="font-semibold text-ink">Deterministic Impact Formula</p>
          <p className="tabular-nums leading-relaxed text-ink">{swap.impact.method}</p>
          <div className="flex flex-wrap gap-1.5">
            {swap.impact.constantsUsed.map((c) => (
              <span
                key={c}
                className="tabular-nums rounded-md border border-border bg-surface-subtle px-2 py-0.5 text-[11px] font-medium text-ink-secondary"
              >
                {c}
              </span>
            ))}
          </div>
          <p>
            <strong className="font-semibold text-ink">Sources:</strong> {swap.impact.source}
          </p>
          <p>
            <strong className="font-semibold text-ink">Sensitivity note:</strong>{" "}
            {swap.impact.sensitivityNote}
          </p>
        </div>
      )}
    </div>
  );
});
