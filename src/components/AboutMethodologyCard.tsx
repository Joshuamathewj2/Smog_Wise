/**
 * About, privacy guarantees, medical safety notice, and external methodology references.
 */

"use client";

import React from "react";
import { ExternalLink, HeartPulse, Leaf, ShieldCheck } from "lucide-react";
import { REFERENCE_LINKS } from "@/constants/defaults";
import { Card } from "./ui/Card";
import { PillBadge } from "./ui/Chip";

export interface AboutMethodologyCardProps {
  className?: string;
}

/**
 * Displays SmogWise privacy guarantees, non-medical disclaimer, and scientific source links.
 */
export const AboutMethodologyCard = React.memo(function AboutMethodologyCard({
  className = "",
}: AboutMethodologyCardProps) {
  return (
    <Card
      id="settings"
      as="section"
      aria-label="About, privacy, and data sources"
      className={`scroll-mt-24 space-y-4 ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div>
          <h2 className="text-card-title text-ink">About, Privacy &amp; Methodology</h2>
          <p className="mt-0.5 text-sm text-ink-secondary">
            System configuration, local data storage guarantees, and verified scientific conversion
            factors.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <PillBadge tone="neutral">
            <ShieldCheck className="h-3.5 w-3.5 text-primary" strokeWidth={1.75} aria-hidden="true" />
            <span>No accounts · Browser localStorage</span>
          </PillBadge>
          <PillBadge tone="neutral">
            <Leaf className="h-3.5 w-3.5 text-primary" strokeWidth={1.75} aria-hidden="true" />
            <span>Deterministic math</span>
          </PillBadge>
        </div>
      </div>

      <div className="flex items-start gap-3 rounded-tile border border-border bg-surface-subtle p-4 text-xs leading-relaxed text-ink-secondary">
        <HeartPulse
          className="mt-0.5 h-4 w-4 shrink-0 text-primary"
          strokeWidth={1.75}
          aria-hidden="true"
        />
        <p>
          <strong className="font-semibold text-ink">Not medical advice:</strong> SmogWise provides
          informational air-quality planning only. For asthma, breathing symptoms, children, or
          elderly care, consult a qualified physician or pediatrician.
        </p>
      </div>

      <footer className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs text-ink-secondary">
        <span>
          Open-source (MIT) · Built with Next.js 14, Vercel AI SDK, Zod &amp; deterministic Impact
          Engine.
        </span>
        <div className="flex flex-wrap items-center gap-4">
          {REFERENCE_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-medium text-ink hover:text-primary hover:underline"
            >
              {link.label}
              <ExternalLink className="h-3 w-3" strokeWidth={1.75} aria-hidden="true" />
            </a>
          ))}
        </div>
      </footer>
    </Card>
  );
});
