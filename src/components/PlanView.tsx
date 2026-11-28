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
import { Button } from "./ui/Button";
import { Card, CardHeader } from "./ui/Card";
import { PillBadge } from "./ui/Chip";

interface PlanViewProps {
  plan: DailyPlan;
  activeSwapIds: Set<string>;
  onToggleSwap: (swapId: string) => void;
}

const SECTION_ICONS: Record<PlanSection["id"], React.ReactNode> = {
  routine: <Sun className="h-5 w-5 text-primary" strokeWidth={1.75} />,
  indoor: <Home className="h-5 w-5 text-primary" strokeWidth={1.75} />,
  swaps: <ArrowRightLeft className="h-5 w-5 text-primary" strokeWidth={1.75} />,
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
      className={`mt-4 rounded-tile border p-4 transition-colors duration-150 ${
        active
          ? "border-primary bg-success-bg/50"
          : "border-border bg-surface-subtle"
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
          >
            <Info className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>How we calculate</span>
            {showMath ? (
              <ChevronUp className="h-3.5 w-3.5" strokeWidth={1.75} />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" strokeWidth={1.75} />
            )}
          </Button>

          <Button
            type="button"
            role="switch"
            aria-checked={active}
            variant={active ? "primary" : "secondary"}
            size="sm"
            onClick={onToggle}
          >
            <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />
            <span>{active ? "Swap Active" : "Try This Swap"}</span>
          </Button>
        </div>
      </div>

      {showMath && (
        <div className="mt-3.5 space-y-2.5 rounded-tile border border-border bg-surface p-4 text-xs text-ink-secondary">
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
}

export function PlanView({ plan, activeSwapIds, onToggleSwap }: PlanViewProps) {
  return (
    <div className="space-y-6">
      {plan.isFallbackPlan && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-tile border border-border bg-warning-bg px-4 py-3 text-sm text-warning-text"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
          <div>
            <strong className="font-semibold">Labeled Fallback Plan:</strong>{" "}
            {plan.fallbackNotice ||
              "Live LLM was unreachable, so a deterministic fallback plan grounded in live AQI is shown."}
          </div>
        </div>
      )}

      {/* Plan Summary & Provenance */}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <PillBadge tone="success">
            <Cpu className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>
              {plan.isFallbackPlan
                ? "Deterministic Fallback Template"
                : `Live GenAI (${plan.provider}/${plan.model}) · Zod-validated`}
              {plan.latencyMs ? ` · ${(plan.latencyMs / 1000).toFixed(1)}s` : ""}
              {plan.repairRetried ? " · auto-repaired" : ""}
            </span>
          </PillBadge>
          <span className="tabular-nums text-xs text-ink-secondary">
            Generated {new Date(plan.generatedAt).toLocaleTimeString()}
          </span>
        </div>
        <p className="mt-3.5 text-base font-medium leading-relaxed text-ink">{plan.summary}</p>
        <p className="mt-2 text-xs text-ink-secondary">{plan.dataCitation}</p>
      </Card>

      {/* 3 Plan Sections */}
      <div className="space-y-6">
        {plan.sections.map((section) => (
          <Card key={section.id} as="section" aria-label={section.title}>
            <CardHeader
              bordered
              icon={SECTION_ICONS[section.id]}
              title={section.title}
              subtitle={section.subtitle}
            />

            <div className="mt-4 divide-y divide-border">
              {section.items.map((item) => (
                <article key={item.id} className="py-4 first:pt-1 last:pb-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-sm font-semibold text-ink">{item.title}</h4>
                    {item.timeWindow && (
                      <PillBadge tone="neutral" className="tabular-nums">
                        <Clock className="h-3 w-3" strokeWidth={1.75} />
                        <span>{item.timeWindow}</span>
                      </PillBadge>
                    )}
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">
                    {item.action}
                  </p>
                  <p className="mt-1.5 text-xs text-ink-secondary">
                    <strong className="font-semibold text-ink">Why:</strong> {item.why}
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
          </Card>
        ))}
      </div>

      {/* Mandatory Medical Safety Disclaimer */}
      <div
        role="note"
        className="flex items-start gap-2.5 rounded-card border border-border bg-surface px-5 py-4 text-xs text-ink-secondary shadow-card"
      >
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-ink-secondary" strokeWidth={1.75} />
        <p>
          <strong className="font-semibold text-ink">Health &amp; Safety Notice:</strong>{" "}
          {plan.disclaimer}
        </p>
      </div>
    </div>
  );
}
