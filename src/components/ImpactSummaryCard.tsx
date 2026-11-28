/**
 * Live quantified Impact Ledger aggregating CO2, PM2.5 exposure, and INR savings from active swaps.
 */

"use client";

import React, { useState } from "react";
import { Check, Copy, IndianRupee, Leaf, Share2, Wind } from "lucide-react";
import { MONTHLY_SMOG_WEEKDAYS } from "@/constants/impact";
import { sumSelectedImpacts } from "@/lib/impact";
import type { AqiData, SwapOption } from "@/types";
import { Button } from "./ui/Button";
import { Card } from "./ui/Card";
import { PillBadge } from "./ui/Chip";
import { StatTile } from "./ui/StatTile";

export interface ImpactSummaryCardProps {
  selectedSwaps: SwapOption[];
  totalAvailableSwaps: number;
  aqi: AqiData;
  onShareToCommunity: (summaryText: string, co2Kg: number) => void;
}

/**
 * Live quantified Impact Ledger aggregating CO2, PM2.5 exposure, and INR savings from active swaps.
 */
export const ImpactSummaryCard = React.memo(function ImpactSummaryCard({
  selectedSwaps,
  totalAvailableSwaps,
  aqi,
  onShareToCommunity,
}: ImpactSummaryCardProps) {
  const [copied, setCopied] = useState(false);
  const [shared, setShared] = useState(false);
  const totals = sumSelectedImpacts(selectedSwaps);

  const shareMessage =
    `SmogWise Plan for ${aqi.city} (US AQI ${aqi.aqiUS}, PM2.5 ${aqi.pm25} µg/m³): ` +
    `Choosing ${totals.activeCount} swap(s) today saves ${totals.co2SavedKg} kg CO₂, avoids ${totals.pm25AvoidedUg} µg PM2.5 exposure` +
    (totals.outdoorMinSaved > 0 ? ` (${totals.outdoorMinSaved} min peak exposure)` : "") +
    (totals.moneySavedInr > 0 ? `, and saves ₹${totals.moneySavedInr}/day` : "") +
    `. Best outdoor window: ${aqi.bestWindow.startLabel}–${aqi.bestWindow.endLabel}.`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareMessage);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // clipboard blocked in headless context
    }
  };

  const handleShare = () => {
    const labels = selectedSwaps.map((s) => s.label).join(" + ");
    onShareToCommunity(
      labels
        ? `Today's family pledge: ${labels} (cuts ${totals.co2SavedKg} kg CO₂ & ${totals.pm25AvoidedUg} µg PM2.5 at AQI ${aqi.aqiUS}).`
        : `Monitoring ${aqi.city} AQI ${aqi.aqiUS} — shifting outdoor play to ${aqi.bestWindow.startLabel}–${aqi.bestWindow.endLabel}.`,
      totals.co2SavedKg
    );
    setShared(true);
    setTimeout(() => setShared(false), 3000);
  };

  return (
    <Card
      as="section"
      aria-live="polite"
      aria-label="Live quantified impact ledger"
      className="relative overflow-hidden"
    >
      <div
        aria-hidden="true"
        className="absolute inset-y-0 left-0 w-[5px] bg-primary"
      />

      <div className="flex flex-wrap items-start justify-between gap-4 pl-2">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-card-title text-ink">Your Choices Today — Quantified</h2>
            <PillBadge tone="success" dot>
              Deterministic Impact Engine · Zero LLM Math
            </PillBadge>
          </div>
          <p className="mt-1 text-sm text-ink-secondary">
            {totals.activeCount === 0
              ? `Toggle any of the ${totalAvailableSwaps} swaps below to see exact CO₂, PM2.5 exposure, and ₹ impact update live.`
              : `${totals.activeCount} of ${totalAvailableSwaps} swaps active. Computed deterministically from UK DEFRA & US EPA constants.`}
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Button variant="secondary" size="sm" onClick={handleCopy}>
            {copied ? (
              <Check className="h-4 w-4 text-success-text" strokeWidth={1.75} />
            ) : (
              <Copy className="h-4 w-4" strokeWidth={1.75} />
            )}
            <span>{copied ? "Copied for WhatsApp" : "Copy Family Summary"}</span>
          </Button>
          <Button variant="primary" size="sm" onClick={handleShare}>
            {shared ? (
              <Check className="h-4 w-4" strokeWidth={1.75} />
            ) : (
              <Share2 className="h-4 w-4" strokeWidth={1.75} />
            )}
            <span>{shared ? "Posted to Colony Board!" : "Share to Colony Board"}</span>
          </Button>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 pl-2 md:grid-cols-3">
        <StatTile
          icon={<Leaf className="h-4 w-4 text-success-text" strokeWidth={1.75} />}
          label="CO₂ Emissions Saved"
          value={`−${totals.co2SavedKg.toFixed(2)}`}
          unit="kg/day"
          helper={
            <span className="tabular-nums">
              ≈ −{(totals.co2SavedKg * MONTHLY_SMOG_WEEKDAYS).toFixed(1)} kg over{" "}
              {MONTHLY_SMOG_WEEKDAYS} winter smog weekdays
            </span>
          }
        />

        <StatTile
          icon={<Wind className="h-4 w-4 text-primary" strokeWidth={1.75} aria-hidden="true" />}
          label="PM2.5 Exposure Avoided"
          value={`−${totals.pm25AvoidedUg.toFixed(1)}`}
          unit="µg"
          helper={
            <span className="tabular-nums">
              {totals.outdoorMinSaved > 0
                ? `−${totals.outdoorMinSaved} min peak exposure at AQI ${aqi.aqiUS}`
                : "Indoor + timing filtration gain"}
            </span>
          }
        />

        <StatTile
          icon={
            <IndianRupee className="h-4 w-4 text-primary" strokeWidth={1.75} aria-hidden="true" />
          }
          label="Net Money Saved"
          value={`₹${totals.moneySavedInr}`}
          unit="/day"
          helper={
            <span className="tabular-nums">
              Net after est. transit fares (≈ ₹
              {(totals.moneySavedInr * MONTHLY_SMOG_WEEKDAYS).toLocaleString("en-IN")}
              /month)
            </span>
          }
        />
      </div>
    </Card>
  );
});
