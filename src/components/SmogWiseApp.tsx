/**
 * Thin composition root wiring SmogWise hooks to memoized presentational sections.
 */

"use client";

import { useCallback, useRef } from "react";
import { useAqiData, useLocalPreferences, usePlan } from "@/hooks";
import type { CityResult } from "@/types";
import { AboutMethodologyCard } from "./AboutMethodologyCard";
import { AqiCard } from "./AqiCard";
import { CitySearch } from "./CitySearch";
import { CommunityBoard } from "./CommunityBoard";
import { CompareCitiesTable } from "./CompareCitiesTable";
import { ErrorRetryCard } from "./ErrorRetryCard";
import { FamilyPlanSection } from "./FamilyPlanSection";
import { AppShell } from "./layout/AppShell";
import { Card } from "./ui/Card";
import { AqiDashboardSkeleton } from "./ui/Skeleton";

/**
 * Top-level SmogWise application shell composing live AQI, family planner, ledger, chat, and wall.
 */
export function SmogWiseApp() {
  const {
    selectedCity,
    profile,
    communityTips,
    setProfile,
    selectCity,
    loadDemoPreset,
    addCommunityTip,
    upvoteTip,
  } = useLocalPreferences();

  const { aqi, loadingAqi, aqiError, lastUpdatedLabel, setAqi, refreshAqi } =
    useAqiData(selectedCity);

  const {
    plan,
    loadingPlan,
    planError,
    activeSwapIds,
    allSwaps,
    selectedSwaps,
    buildPlan,
    toggleSwap,
    clearPlan,
  } = usePlan();

  const planAnchorRef = useRef<HTMLDivElement>(null);

  const handleSelectCity = useCallback(
    (city: CityResult) => {
      selectCity(city);
      clearPlan();
    },
    [selectCity, clearPlan]
  );

  const handleBuildPlan = useCallback(async () => {
    const ok = await buildPlan(profile, aqi, setAqi);
    if (ok) {
      setTimeout(() => {
        planAnchorRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 120);
    }
  }, [aqi, buildPlan, profile, setAqi]);

  return (
    <AppShell
      lastUpdatedLabel={lastUpdatedLabel}
      isFallback={aqi?.isFallback}
      refreshing={loadingAqi}
      onRefresh={() => void refreshAqi()}
    >
      <div id="dashboard" className="scroll-mt-24 space-y-6">
        <div>
          <h1 className="text-[2rem] font-bold leading-[1.14] tracking-[-0.02em] text-ink sm:text-page-title">
            Turn today&apos;s smog into a clear family plan
          </h1>
          <p className="mt-2 max-w-3xl text-base text-ink-secondary sm:text-page-subtitle">
            Monitor hyperlocal air quality, pinpoint your cleanest daytime outdoor window, and
            quantify low-emission household swaps.
          </p>
        </div>

        <Card as="section" aria-label="Select your city">
          <CitySearch
            selectedCity={selectedCity}
            onSelectCity={handleSelectCity}
            loadingAqi={loadingAqi}
          />
        </Card>

        <div aria-live="polite" aria-busy={loadingAqi} className="space-y-6">
          {loadingAqi && !aqi && <AqiDashboardSkeleton />}
          {aqiError && <ErrorRetryCard message={aqiError} onRetry={() => void refreshAqi()} />}
          {aqi && (
            <AqiCard aqi={aqi} onRefresh={() => void refreshAqi()} refreshing={loadingAqi} />
          )}
        </div>
      </div>

      <CompareCitiesTable
        selectedCity={selectedCity}
        aqi={aqi}
        loadingAqi={loadingAqi}
        onSelectCity={handleSelectCity}
      />

      <FamilyPlanSection
        profile={profile}
        aqi={aqi}
        plan={plan}
        loadingPlan={loadingPlan}
        planError={planError}
        activeSwapIds={activeSwapIds}
        selectedSwaps={selectedSwaps}
        totalAvailableSwaps={allSwaps.length}
        planAnchorRef={planAnchorRef}
        onProfileChange={setProfile}
        onBuildPlan={() => void handleBuildPlan()}
        onLoadDemoPreset={loadDemoPreset}
        onToggleSwap={toggleSwap}
        onShareTip={addCommunityTip}
      />

      <div id="alerts" className="scroll-mt-24">
        <CommunityBoard
          city={selectedCity.name}
          tips={communityTips}
          onAddTip={addCommunityTip}
          onUpvote={upvoteTip}
        />
      </div>

      <AboutMethodologyCard />
    </AppShell>
  );
}
