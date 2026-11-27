"use client";

import { useState } from "react";
import {
  AlertTriangle,
  ArrowRightLeft,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Cpu,
  Home,
  Info,
  ShieldAlert,
  Sun,
} from "lucide-react";
import type { DailyPlan, PlanSection, SwapOption } from "@/lib/types";

interface PlanViewProps {
  plan: DailyPlan;
  activeSwapIds: Set<string>;
  onToggleSwap: (swapId: string) => void;
}

const SECTION_ICONS: Record<PlanSection["id"], React.ReactNode> = {
  routine: <Sun className="h-5 w-5 text-emerald-700" />,
  indoor: <Home className="h-5 w-5 text-emerald-700" />,
  swaps: <ArrowRightLeft className="h-5 w-5 text-emerald-700" />,
};

function SwapCard({
  swap,
  active,
  onToggle,
}: {
  swap: SwapOption;
  active: boolean;
  onToggle: () => void;
}) {
  const [showMath, setShowMath] = useState(false);

  return (
    <div
      className={`mt-3 rounded-xl border p-3.5 transition ${
        active
          ? "border-emerald-600 bg-emerald-50/70 shadow-sm"
          : "border-slate-200 bg-slate-50/60 hover:border-emerald-300"
      }`}
    >
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wide text-emerald-900">
              {swap.from} → {swap.to}
            </span>
            <span className="text-xs text-slate-500">· {swap.label}</span>
          </div>

          <div className="flex flex-wrap gap-1.5 font-mono text-xs">
            {swap.impact.co2SavedKg > 0 && (
              <span className="rounded-md bg-emerald-900/10 px-2 py-0.5 font-semibold text-emerald-950">
                −{swap.impact.co2SavedKg} kg CO₂
              </span>
            )}
            {swap.impact.pm25AvoidedUg > 0 && (
              <span className="rounded-md bg-sky-900/10 px-2 py-0.5 font-semibold text-sky-950">
                −{swap.impact.pm25AvoidedUg} µg PM2.5
                {swap.impact.outdoorMinSaved > 0 ? ` (−${swap.impact.outdoorMinSaved} min)` : ""}
              </span>
            )}
            {swap.impact.moneySavedInr > 0 && (
              <span className="rounded-md bg-amber-900/10 px-2 py-0.5 font-semibold text-amber-950">
                Saves ₹{swap.impact.moneySavedInr}/day
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowMath((s) => !s)}
            aria-expanded={showMath}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-emerald-600 hover:text-emerald-900"
          >
            <Info className="h-3.5 w-3.5" />
            How we calculate
            {showMath ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
          </button>

          <button
            type="button"
            role="switch"
            aria-checked={active}
            onClick={onToggle}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
              active
                ? "bg-emerald-800 text-white shadow-sm hover:bg-emerald-900"
                : "border border-emerald-700 bg-white text-emerald-900 hover:bg-emerald-50"
            }`}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            {active ? "Swap Active" : "Try This Swap"}
          </button>
        </div>
      </div>

      {showMath && (
        <div className="mt-3 space-y-2 rounded-lg border border-slate-200 bg-white p-3 text-xs text-slate-700">
          <p className="font-semibold text-slate-900">Deterministic Impact Formula</p>
          <p className="font-mono text-[11px] leading-relaxed text-slate-800">
            {swap.impact.method}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {swap.impact.constantsUsed.map((c) => (
              <span
                key={c}
                className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[10px] text-slate-700"
              >
                {c}
              </span>
            ))}
          </div>
          <p className="text-[11px] text-slate-600">
            <strong>Sources:</strong> {swap.impact.source}
          </p>
          <p className="text-[11px] italic text-slate-500">
            <strong>Sensitivity note:</strong> {swap.impact.sensitivityNote}
          </p>
        </div>
      )}
    </div>
  );
}

export function PlanView({ plan, activeSwapIds, onToggleSwap }: PlanViewProps) {
  return (
    <div className="space-y-5">
      {plan.isFallbackPlan && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <div>
            <strong>Labeled Fallback Plan:</strong>{" "}
            {plan.fallbackNotice ||
              "Live LLM was unreachable, so a deterministic fallback plan grounded in live AQI is shown."}
          </div>
        </div>
      )}

      {/* Plan Summary & Provenance */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-900">
            <Cpu className="h-3.5 w-3.5" />
            {plan.isFallbackPlan
              ? "Deterministic Fallback Template"
              : `Live GenAI (${plan.provider}/${plan.model}) · Zod-validated`}
            {plan.latencyMs ? ` · ${(plan.latencyMs / 1000).toFixed(1)}s` : ""}
            {plan.repairRetried ? " · auto-repaired" : ""}
          </span>
          <span className="font-mono text-[11px] text-slate-500">
            Generated {new Date(plan.generatedAt).toLocaleTimeString()}
          </span>
        </div>
        <p className="mt-3 text-base font-medium leading-relaxed text-slate-900">{plan.summary}</p>
        <p className="mt-2 text-xs text-slate-500">{plan.dataCitation}</p>
      </div>

      {/* 3 Plan Sections */}
      <div className="space-y-4">
        {plan.sections.map((section) => (
          <section
            key={section.id}
            aria-label={section.title}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
          >
            <div className="flex items-start gap-3 border-b border-slate-100 pb-3.5">
              <div className="rounded-xl bg-emerald-50 p-2">{SECTION_ICONS[section.id]}</div>
              <div>
                <h3 className="text-base font-bold text-slate-900">{section.title}</h3>
                <p className="text-xs text-slate-500">{section.subtitle}</p>
              </div>
            </div>

            <div className="mt-4 divide-y divide-slate-100">
              {section.items.map((item) => (
                <article key={item.id} className="py-4 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-sm font-bold text-slate-900">{item.title}</h4>
                    {item.timeWindow && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 font-mono text-xs font-medium text-slate-700">
                        <Clock className="h-3 w-3" />
                        {item.timeWindow}
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-700">{item.action}</p>
                  <p className="mt-1 text-xs text-slate-500">
                    <strong className="font-semibold text-slate-700">Why:</strong> {item.why}
                  </p>

                  {item.swaps &&
                    item.swaps.map((swap) => (
                      <SwapCard
                        key={swap.id}
                        swap={swap}
                        active={activeSwapIds.has(swap.id)}
                        onToggle={() => onToggleSwap(swap.id)}
                      />
                    ))}
                </article>
              ))}
            </div>
          </section>
        ))}
      </div>

      {/* Mandatory Medical Safety Disclaimer */}
      <div
        role="note"
        className="flex items-start gap-2.5 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600"
      >
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
        <p>
          <strong>Health &amp; Safety Notice:</strong> {plan.disclaimer}
        </p>
      </div>
    </div>
  );
}
