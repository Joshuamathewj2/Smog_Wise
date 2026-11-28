/**
 * Family smog planner section combining profile input, impact ledger, 3-part plan, and chat.
 */

"use client";

import React from "react";
import type { AqiData, DailyPlan, LifestyleProfile, NewCommunityTipInput, SwapOption } from "@/types";
import { ErrorRetryCard } from "./ErrorRetryCard";
import { ImpactSummaryCard } from "./ImpactSummaryCard";
import { PlanChat } from "./PlanChat";
import { PlanView } from "./PlanView";
import { ProfileForm } from "./ProfileForm";
import { PlanSkeleton } from "./ui/Skeleton";

export interface FamilyPlanSectionProps {
  profile: LifestyleProfile;
  aqi: AqiData | null;
  plan: DailyPlan | null;
  loadingPlan: boolean;
  planError: string | null;
  activeSwapIds: Set<string>;
  selectedSwaps: SwapOption[];
  totalAvailableSwaps: number;
  planAnchorRef: React.RefObject<HTMLDivElement>;
  onProfileChange: (updated: LifestyleProfile) => void;
  onBuildPlan: () => void;
  onLoadDemoPreset: () => void;
  onToggleSwap: (swapId: string) => void;
  onShareTip: (tip: NewCommunityTipInput) => void;
}

/**
 * Renders the end-to-end personalized family smog planning workflow.
 */
export const FamilyPlanSection = React.memo(function FamilyPlanSection({
  profile,
  aqi,
  plan,
  loadingPlan,
  planError,
  activeSwapIds,
  selectedSwaps,
  totalAvailableSwaps,
  planAnchorRef,
  onProfileChange,
  onBuildPlan,
  onLoadDemoPreset,
  onToggleSwap,
  onShareTip,
}: FamilyPlanSectionProps) {
  return (
    <div id="family-plan" className="scroll-mt-24 space-y-6">
      <ProfileForm
        profile={profile}
        onChange={onProfileChange}
        onSubmit={onBuildPlan}
        onLoadDemoPreset={onLoadDemoPreset}
        loadingPlan={loadingPlan}
        disabled={!aqi}
      />

      <div aria-live="polite" aria-busy={loadingPlan} className="space-y-6">
        {loadingPlan && <PlanSkeleton city={profile.city} />}
        {planError && (
          <ErrorRetryCard message={planError} actionLabel="Try Again" onRetry={onBuildPlan} />
        )}
        {plan && aqi && (
          <div ref={planAnchorRef} className="scroll-mt-24 space-y-6">
            <ImpactSummaryCard
              selectedSwaps={selectedSwaps}
              totalAvailableSwaps={totalAvailableSwaps}
              aqi={aqi}
              onShareToCommunity={(summaryText, co2Kg) =>
                onShareTip({
                  colony: `${aqi.city} Resident`,
                  city: aqi.city,
                  authorLabel: "Your Family",
                  category: "carpool",
                  tip: summaryText,
                  estimatedCo2SavedKg: co2Kg,
                })
              }
            />
            <PlanView plan={plan} activeSwapIds={activeSwapIds} onToggleSwap={onToggleSwap} />
            <PlanChat profile={profile} aqi={aqi} planSummary={plan.summary} />
          </div>
        )}
      </div>
    </div>
  );
});
