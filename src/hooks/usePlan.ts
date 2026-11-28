/**
 * Hook for generating personalized 3-part smog plans and managing active impact swaps.
 */

"use client";

import { useCallback, useMemo, useState } from "react";
import type { AqiData, DailyPlan, LifestyleProfile, SwapOption } from "@/types";

export interface UsePlanReturn {
  plan: DailyPlan | null;
  loadingPlan: boolean;
  planError: string | null;
  activeSwapIds: Set<string>;
  allSwaps: SwapOption[];
  selectedSwaps: SwapOption[];
  buildPlan: (
    profile: LifestyleProfile,
    aqi: AqiData | null,
    onAqiUpdated?: (freshAqi: AqiData) => void
  ) => Promise<boolean>;
  toggleSwap: (swapId: string) => void;
  clearPlan: () => void;
}

/**
 * Coordinates `/api/plan` requests and interactive swap toggles for the live Impact Ledger.
 */
export function usePlan(): UsePlanReturn {
  const [plan, setPlan] = useState<DailyPlan | null>(null);
  const [loadingPlan, setLoadingPlan] = useState<boolean>(false);
  const [planError, setPlanError] = useState<string | null>(null);
  const [activeSwapIds, setActiveSwapIds] = useState<Set<string>>(new Set());

  const clearPlan = useCallback(() => {
    setPlan(null);
    setPlanError(null);
    setActiveSwapIds(new Set());
  }, []);

  const buildPlan = useCallback(
    async (
      profile: LifestyleProfile,
      aqi: AqiData | null,
      onAqiUpdated?: (freshAqi: AqiData) => void
    ): Promise<boolean> => {
      if (!aqi) return false;
      setLoadingPlan(true);
      setPlanError(null);

      try {
        const res = await fetch("/api/plan", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ profile, aqi }),
        });
        const data = (await res.json()) as { plan?: DailyPlan; aqi?: AqiData; error?: string };
        if (!res.ok || !data.plan) {
          throw new Error(data.error || "Could not generate plan");
        }
        setPlan(data.plan);
        if (data.aqi && onAqiUpdated) {
          onAqiUpdated(data.aqi);
        }
        setActiveSwapIds(new Set());
        return true;
      } catch (err) {
        setPlanError(err instanceof Error ? err.message : "Unexpected error generating plan");
        return false;
      } finally {
        setLoadingPlan(false);
      }
    },
    []
  );

  const allSwaps = useMemo<SwapOption[]>(() => {
    if (!plan) return [];
    const list: SwapOption[] = [];
    for (const sec of plan.sections) {
      for (const item of sec.items) {
        for (const sw of item.swaps ?? []) {
          list.push(sw);
        }
      }
    }
    return list;
  }, [plan]);

  const selectedSwaps = useMemo(
    () => allSwaps.filter((s) => activeSwapIds.has(s.id)),
    [allSwaps, activeSwapIds]
  );

  const toggleSwap = useCallback((swapId: string) => {
    setActiveSwapIds((prev) => {
      const next = new Set(prev);
      if (next.has(swapId)) next.delete(swapId);
      else next.add(swapId);
      return next;
    });
  }, []);

  return {
    plan,
    loadingPlan,
    planError,
    activeSwapIds,
    allSwaps,
    selectedSwaps,
    buildPlan,
    toggleSwap,
    clearPlan,
  };
}
