"use client";

import { useState } from "react";
import { Check, Copy, IndianRupee, Leaf, Share2, Wind } from "lucide-react";
import { sumSelectedImpacts } from "@/lib/impact";
import type { AqiData, SwapOption } from "@/lib/types";

interface ImpactSummaryCardProps {
  selectedSwaps: SwapOption[];
  totalAvailableSwaps: number;
  aqi: AqiData;
  onShareToCommunity: (summaryText: string, co2Kg: number) => void;
}

export function ImpactSummaryCard({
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
    <section
      aria-live="polite"
      aria-label="Live quantified impact ledger"
      className="rounded-2xl border-2 border-emerald-700/30 bg-gradient-to-br from-emerald-950 via-emerald-900 to-slate-900 p-5 text-white shadow-lg sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-xs font-semibold text-emerald-200">
            Deterministic Impact Engine · Zero LLM Math
          </span>
          <h2 className="mt-1.5 text-xl font-bold tracking-tight">
            Your Choices Today — Quantified
          </h2>
          <p className="text-xs text-emerald-100/80">
            {totals.activeCount === 0
              ? `Toggle any of the ${totalAvailableSwaps} swaps below to see exact CO₂, PM2.5 exposure, and ₹ impact update live.`
              : `${totals.activeCount} of ${totalAvailableSwaps} swaps active. Computed deterministically from UK DEFRA & US EPA constants.`}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 text-xs font-semibold text-white transition hover:bg-white/20"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Copied for WhatsApp" : "Copy Family Summary"}
          </button>
          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3 py-2 text-xs font-bold text-emerald-950 transition hover:bg-emerald-400"
          >
            {shared ? <Check className="h-3.5 w-3.5" /> : <Share2 className="h-3.5 w-3.5" />}
            {shared ? "Posted to Colony Board!" : "Share to Colony Board"}
          </button>
        </div>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-white/10 bg-white/10 p-4 backdrop-blur-sm">
          <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-200">
            <Leaf className="h-4 w-4" />
            CO₂ Emissions Saved
          </div>
          <div className="mt-1.5 font-mono text-3xl font-extrabold text-white">
            −{totals.co2SavedKg.toFixed(2)}{" "}
            <span className="text-sm font-medium text-emerald-200">kg/day</span>
          </div>
          <div className="mt-1 text-[11px] text-emerald-100/75">
            ≈ −{(totals.co2SavedKg * 22).toFixed(1)} kg over 22 winter smog weekdays
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-white/10 p-4 backdrop-blur-sm">
          <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-200">
            <Wind className="h-4 w-4" />
            PM2.5 Exposure Avoided
          </div>
          <div className="mt-1.5 font-mono text-3xl font-extrabold text-white">
            −{totals.pm25AvoidedUg.toFixed(1)}{" "}
            <span className="text-sm font-medium text-emerald-200">µg</span>
          </div>
          <div className="mt-1 text-[11px] text-emerald-100/75">
            {totals.outdoorMinSaved > 0
              ? `−${totals.outdoorMinSaved} min peak exposure at AQI ${aqi.aqiUS}`
              : "Indoor + timing filtration gain"}
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-white/10 p-4 backdrop-blur-sm">
          <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-200">
            <IndianRupee className="h-4 w-4" />
            Net Money Saved
          </div>
          <div className="mt-1.5 font-mono text-3xl font-extrabold text-white">
            ₹{totals.moneySavedInr}{" "}
            <span className="text-sm font-medium text-emerald-200">/day</span>
          </div>
          <div className="mt-1 text-[11px] text-emerald-100/75">
            Net after est. transit fares (≈ ₹{(totals.moneySavedInr * 22).toLocaleString("en-IN")}/month)
          </div>
        </div>
      </div>
    </section>
  );
}
