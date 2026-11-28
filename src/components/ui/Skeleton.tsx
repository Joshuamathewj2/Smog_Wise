/**
 * Accessible loading skeleton placeholders for AQI telemetry and daily plans.
 */

import React from "react";
import { Card } from "./Card";

export const Skeleton = React.memo(function Skeleton({ className = "" }: { className?: string }) {
  return <div aria-hidden="true" className={`skeleton-shimmer rounded-tile ${className}`} />;
});

export const AqiDashboardSkeleton = React.memo(function AqiDashboardSkeleton() {
  return (
    <div role="status" aria-label="Loading live air quality" className="space-y-6">
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[2fr_3fr]">
        {/* Hero Card Skeleton */}
        <Card className="flex min-h-[300px] flex-col justify-between">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-2">
              <Skeleton className="h-6 w-36" />
              <Skeleton className="h-5 w-28 rounded-full" />
            </div>
            <Skeleton className="h-7 w-28 rounded-full" />
          </div>
          <div className="my-6 space-y-2">
            <Skeleton className="h-4 w-16" />
            <Skeleton className="h-20 w-40" />
          </div>
          <Skeleton className="h-16 w-full" />
        </Card>

        {/* Key Pollutants Card Skeleton */}
        <Card className="space-y-4">
          <Skeleton className="h-6 w-40" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
          </div>
        </Card>
      </div>

      {/* Forecast Chart Skeleton */}
      <Card className="space-y-5">
        <div className="flex items-center justify-between">
          <Skeleton className="h-6 w-64" />
          <Skeleton className="h-4 w-56" />
        </div>
        <Skeleton className="h-52 w-full" />
        <Skeleton className="h-4 w-full" />
      </Card>
    </div>
  );
});

export const PlanSkeleton = React.memo(function PlanSkeleton({ city }: { city: string }) {
  return (
    <div
      role="status"
      aria-label="Generating personalized smog plan"
      className="space-y-6"
    >
      <Card className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-semibold text-ink">
            Generating structured 3-part plan for {city} &amp; computing deterministic impact
            numbers…
          </span>
          <Skeleton className="h-6 w-28 rounded-full" />
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
        </div>
      </Card>

      <Card className="space-y-4">
        <Skeleton className="h-6 w-52" />
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-20 w-full" />
      </Card>
    </div>
  );
});
