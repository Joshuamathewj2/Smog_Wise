/**
 * Structured 3-part daily smog plan renderer with interactive SwapCard attachments.
 */

"use client";

import React from "react";
import {
  AlertTriangle,
  ArrowRightLeft,
  Clock,
  Cpu,
  Home,
  ShieldAlert,
  Sun,
} from "lucide-react";
import type { DailyPlan, PlanSectionId } from "@/types";
import { SwapCard } from "./SwapCard";
import { Card, CardHeader } from "./ui/Card";
import { PillBadge } from "./ui/Chip";

export interface PlanViewProps {
  plan: DailyPlan;
  activeSwapIds: Set<string>;
  onToggleSwap: (swapId: string) => void;
}

const SECTION_ICONS: Record<PlanSectionId, React.ReactNode> = {
  routine: <Sun className="h-5 w-5 text-primary" strokeWidth={1.75} aria-hidden="true" />,
  indoor: <Home className="h-5 w-5 text-primary" strokeWidth={1.75} aria-hidden="true" />,
  swaps: <ArrowRightLeft className="h-5 w-5 text-primary" strokeWidth={1.75} aria-hidden="true" />,
};

/**
 * Displays the Zod-validated 3-part smog plan, provenance badge, swap toggles, and medical notice.
 */
export const PlanView = React.memo(function PlanView({
  plan,
  activeSwapIds,
  onToggleSwap,
}: PlanViewProps) {
  return (
    <div className="space-y-6">
      {plan.isFallbackPlan && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-start gap-2.5 rounded-tile border border-border bg-warning-bg px-4 py-3 text-sm text-warning-text"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <div>
            <strong className="font-semibold">Labeled Fallback Plan:</strong>{" "}
            {plan.fallbackNotice ||
              "Live LLM was unreachable, so a deterministic fallback plan grounded in live AQI is shown."}
          </div>
        </div>
      )}

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <PillBadge tone="success">
            <Cpu className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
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
                    <h3 className="text-sm font-semibold text-ink">{item.title}</h3>
                    {item.timeWindow && (
                      <PillBadge tone="neutral" className="tabular-nums">
                        <Clock className="h-3 w-3" strokeWidth={1.75} aria-hidden="true" />
                        <span>{item.timeWindow}</span>
                      </PillBadge>
                    )}
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">{item.action}</p>
                  <p className="mt-1.5 text-xs text-ink-secondary">
                    <strong className="font-semibold text-ink">Why:</strong> {item.why}
                  </p>

                  {item.swaps?.map((swap) => (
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

      <div
        role="note"
        className="flex items-start gap-2.5 rounded-card border border-border bg-surface px-5 py-4 text-xs text-ink-secondary shadow-card"
      >
        <ShieldAlert
          className="mt-0.5 h-4 w-4 shrink-0 text-ink-secondary"
          strokeWidth={1.75}
          aria-hidden="true"
        />
        <p>
          <strong className="font-semibold text-ink">Health &amp; Safety Notice:</strong>{" "}
          {plan.disclaimer}
        </p>
      </div>
    </div>
  );
});
