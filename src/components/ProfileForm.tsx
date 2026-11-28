/**
 * 60-second privacy-first family lifestyle profile form.
 */

"use client";

import React, { useCallback } from "react";
import { Loader2, ShieldCheck, Wallet } from "lucide-react";
import { BUDGET_OPTIONS } from "@/constants/defaults";
import type { CommuteInfo, HomeInfo, HouseholdInfo, LifestyleProfile } from "@/types";
import { CommuteFields, HomeFields, HouseholdFields } from "./ProfileSections";
import { Button } from "./ui/Button";
import { Card, CardHeader } from "./ui/Card";

export interface ProfileFormProps {
  profile: LifestyleProfile;
  onChange: (updated: LifestyleProfile) => void;
  onSubmit: () => void;
  onLoadDemoPreset: () => void;
  loadingPlan: boolean;
  disabled?: boolean;
}

/**
 * Collects local-only household context and triggers personalized smog plan generation.
 */
export const ProfileForm = React.memo(function ProfileForm({
  profile,
  onChange,
  onSubmit,
  onLoadDemoPreset,
  loadingPlan,
  disabled,
}: ProfileFormProps) {
  const updateHousehold = useCallback(
    (patch: Partial<HouseholdInfo>) =>
      onChange({ ...profile, household: { ...profile.household, ...patch } }),
    [onChange, profile]
  );

  const updateCommute = useCallback(
    (patch: Partial<CommuteInfo>) =>
      onChange({ ...profile, commute: { ...profile.commute, ...patch } }),
    [onChange, profile]
  );

  const updateHome = useCallback(
    (patch: Partial<HomeInfo>) => onChange({ ...profile, home: { ...profile.home, ...patch } }),
    [onChange, profile]
  );

  return (
    <Card as="section" aria-label="60-second family lifestyle profile">
      <CardHeader
        bordered
        title="How does your household live today?"
        subtitle="Stored locally in your browser (localStorage). Zero accounts, zero tracking."
        action={
          <Button variant="secondary" size="sm" onClick={onLoadDemoPreset}>
            Load Demo Family (Delhi, 1 kid age 6, 12 km car)
          </Button>
        }
      />

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-2">
        <HouseholdFields household={profile.household} onPatch={updateHousehold} />
        <CommuteFields commute={profile.commute} onPatch={updateCommute} />
        <HomeFields home={profile.home} onPatch={updateHome} />

        <fieldset className="flex flex-col justify-between space-y-5 rounded-tile border border-border bg-surface-subtle p-5">
          <div>
            <legend className="flex items-center gap-2.5 text-sm font-semibold text-ink">
              <Wallet className="h-4 w-4 text-primary" strokeWidth={1.75} aria-hidden="true" />
              <span>4. Household budget for smog gear</span>
            </legend>
            <div
              className="mt-3 grid grid-cols-3 gap-2"
              role="group"
              aria-label="Household smog gear budget"
            >
              {BUDGET_OPTIONS.map((b) => {
                const active = profile.budget === b.value;
                return (
                  <button
                    key={b.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onChange({ ...profile, budget: b.value })}
                    className={`h-10 rounded-control border px-2.5 text-[13px] font-semibold transition-colors duration-150 ${
                      active
                        ? "border-primary bg-primary text-white"
                        : "border-border bg-surface text-ink-secondary hover:bg-surface-hover hover:text-ink"
                    }`}
                  >
                    {b.label}
                  </button>
                );
              })}
            </div>
          </div>

          <Button
            type="button"
            variant="primary"
            size="lg"
            onClick={onSubmit}
            disabled={loadingPlan || disabled}
            className="w-full"
          >
            {loadingPlan ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} aria-hidden="true" />
                <span>Building personalized smog plan…</span>
              </>
            ) : (
              <span>Build My Daily Smog Plan</span>
            )}
          </Button>
        </fieldset>
      </div>

      <div className="mt-5 flex items-center gap-2 text-xs text-ink-secondary">
        <ShieldCheck className="h-4 w-4 shrink-0 text-primary" strokeWidth={1.75} aria-hidden="true" />
        <span>
          Privacy-first: your profile stays in your browser and is sent ephemerally only when
          generating your plan.
        </span>
      </div>
    </Card>
  );
});
