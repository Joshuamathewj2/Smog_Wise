"use client";

import { Car, Home, Loader2, ShieldCheck, Users, Wallet } from "lucide-react";
import type { BudgetTier, CommuteMode, HomeType, LifestyleProfile, WindowSeal } from "@/lib/types";
import { Button } from "./ui/Button";
import { Card, CardHeader } from "./ui/Card";
import { Chip } from "./ui/Chip";
import { Input } from "./ui/Input";

interface ProfileFormProps {
  profile: LifestyleProfile;
  onChange: (updated: LifestyleProfile) => void;
  onSubmit: () => void;
  onLoadDemoPreset: () => void;
  loadingPlan: boolean;
  disabled?: boolean;
}

const COMMUTE_OPTIONS: Array<{ value: CommuteMode; label: string }> = [
  { value: "car", label: "Car" },
  { value: "bike", label: "Two-wheeler" },
  { value: "bus", label: "Bus" },
  { value: "metro", label: "Metro" },
  { value: "walk", label: "Walk" },
  { value: "cycle", label: "Cycle" },
  { value: "wfh", label: "WFH" },
];

export function ProfileForm({
  profile,
  onChange,
  onSubmit,
  onLoadDemoPreset,
  loadingPlan,
  disabled,
}: ProfileFormProps) {
  const updateHousehold = (patch: Partial<LifestyleProfile["household"]>) =>
    onChange({ ...profile, household: { ...profile.household, ...patch } });

  const updateCommute = (patch: Partial<LifestyleProfile["commute"]>) =>
    onChange({ ...profile, commute: { ...profile.commute, ...patch } });

  const updateHome = (patch: Partial<LifestyleProfile["home"]>) =>
    onChange({ ...profile, home: { ...profile.home, ...patch } });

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
        {/* Q1: Household */}
        <div className="space-y-4 rounded-tile border border-border bg-surface-subtle p-5">
          <div className="flex items-center gap-2.5 text-sm font-semibold text-ink">
            <Users className="h-4 w-4 text-primary" strokeWidth={1.75} />
            <span>1. Who is at home?</span>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input
              id="household-adults"
              label="Adults"
              type="number"
              min={1}
              max={12}
              value={profile.household.adults}
              onChange={(e) =>
                updateHousehold({ adults: Math.max(1, Math.min(12, Number(e.target.value) || 1)) })
              }
              className="tabular-nums font-semibold"
            />
            <Input
              id="household-kids"
              label="Children (0–14)"
              type="number"
              min={0}
              max={10}
              value={profile.household.kids}
              onChange={(e) =>
                updateHousehold({ kids: Math.max(0, Math.min(10, Number(e.target.value) || 0)) })
              }
              className="tabular-nums font-semibold"
            />
          </div>

          {profile.household.kids > 0 && (
            <Input
              id="household-kid-ages"
              label='Child age(s) (optional, e.g. "6" or "4, 9")'
              type="text"
              value={profile.household.kidAges ?? ""}
              onChange={(e) => updateHousehold({ kidAges: e.target.value })}
              placeholder="e.g., 6"
            />
          )}

          <div className="flex flex-wrap gap-4 pt-1">
            <label className="inline-flex cursor-pointer items-center gap-2 text-[13px] font-medium text-ink-secondary">
              <input
                type="checkbox"
                checked={profile.household.elderly}
                onChange={(e) => updateHousehold({ elderly: e.target.checked })}
                className="h-4 w-4 rounded border-border accent-primary focus:ring-primary/30"
              />
              <span>Elderly member (65+)</span>
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2 text-[13px] font-medium text-ink-secondary">
              <input
                type="checkbox"
                checked={profile.household.respiratory}
                onChange={(e) => updateHousehold({ respiratory: e.target.checked })}
                className="h-4 w-4 rounded border-border accent-primary focus:ring-primary/30"
              />
              <span>Asthma / respiratory sensitivity</span>
            </label>
          </div>
        </div>

        {/* Q2: Commute */}
        <div className="space-y-4 rounded-tile border border-border bg-surface-subtle p-5">
          <div className="flex items-center gap-2.5 text-sm font-semibold text-ink">
            <Car className="h-4 w-4 text-primary" strokeWidth={1.75} />
            <span>2. Primary daily commute</span>
          </div>

          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Commute mode">
            {COMMUTE_OPTIONS.map((opt) => {
              const selected = profile.commute.mode === opt.value;
              return (
                <Chip
                  key={opt.value}
                  role="radio"
                  aria-checked={selected}
                  selected={selected}
                  onClick={() => updateCommute({ mode: opt.value })}
                >
                  {opt.label}
                </Chip>
              );
            })}
          </div>

          <div className="pt-2">
            <div className="flex items-center justify-between text-[13px] font-medium text-ink-secondary">
              <label htmlFor="commute-km-range">One-way commute distance</label>
              <span className="tabular-nums font-bold text-ink">
                {profile.commute.oneWayKm} km ({profile.commute.oneWayKm * 2} km round-trip)
              </span>
            </div>
            <input
              id="commute-km-range"
              type="range"
              min={0}
              max={50}
              step={1}
              value={profile.commute.oneWayKm}
              onChange={(e) => updateCommute({ oneWayKm: Number(e.target.value) })}
              className="mt-2.5 h-2 w-full cursor-pointer accent-primary"
            />
          </div>
        </div>

        {/* Q3: Home & Indoor setup */}
        <div className="space-y-4 rounded-tile border border-border bg-surface-subtle p-5">
          <div className="flex items-center gap-2.5 text-sm font-semibold text-ink">
            <Home className="h-4 w-4 text-primary" strokeWidth={1.75} />
            <span>3. Home type &amp; indoor filtration</span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <div className="mb-1.5 text-[13px] font-medium text-ink-secondary">Home type</div>
              <div className="grid grid-cols-2 gap-2">
                {(["apartment", "house"] as HomeType[]).map((t) => {
                  const active = profile.home.type === t;
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() => updateHome({ type: t })}
                      className={`h-10 rounded-control border text-[13px] font-semibold capitalize transition-colors duration-150 ${
                        active
                          ? "border-primary bg-primary text-white"
                          : "border-border bg-surface text-ink-secondary hover:bg-surface-hover hover:text-ink"
                      }`}
                    >
                      {t}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="mb-1.5 text-[13px] font-medium text-ink-secondary">Windows</div>
              <div className="grid grid-cols-2 gap-2">
                {(["sealed", "drafty"] as WindowSeal[]).map((w) => {
                  const active = profile.home.windows === w;
                  return (
                    <button
                      key={w}
                      type="button"
                      onClick={() => updateHome({ windows: w })}
                      className={`h-10 rounded-control border text-[13px] font-semibold capitalize transition-colors duration-150 ${
                        active
                          ? "border-primary bg-primary text-white"
                          : "border-border bg-surface text-ink-secondary hover:bg-surface-hover hover:text-ink"
                      }`}
                    >
                      {w}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 pt-1 text-[13px] font-medium text-ink-secondary">
            <input
              type="checkbox"
              checked={profile.home.purifier}
              onChange={(e) => updateHome({ purifier: e.target.checked })}
              className="h-4 w-4 rounded border-border accent-primary focus:ring-primary/30"
            />
            <span>We already have a HEPA air purifier at home</span>
          </label>
        </div>

        {/* Q4: Budget & Build Button */}
        <div className="flex flex-col justify-between space-y-5 rounded-tile border border-border bg-surface-subtle p-5">
          <div>
            <div className="flex items-center gap-2.5 text-sm font-semibold text-ink">
              <Wallet className="h-4 w-4 text-primary" strokeWidth={1.75} />
              <span>4. Household budget for smog gear</span>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {(
                [
                  { v: "low", label: "Low (DIY)" },
                  { v: "medium", label: "Medium" },
                  { v: "high", label: "Flexible" },
                ] as Array<{ v: BudgetTier; label: string }>
              ).map((b) => {
                const active = profile.budget === b.v;
                return (
                  <button
                    key={b.v}
                    type="button"
                    onClick={() => onChange({ ...profile, budget: b.v })}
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
                <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
                <span>Building personalized smog plan…</span>
              </>
            ) : (
              <span>Build My Daily Smog Plan</span>
            )}
          </Button>
        </div>
      </div>

      <div className="mt-5 flex items-center gap-2 text-xs text-ink-secondary">
        <ShieldCheck className="h-4 w-4 shrink-0 text-primary" strokeWidth={1.75} />
        <span>
          Privacy-first: your profile stays in your browser and is sent ephemerally only when
          generating your plan.
        </span>
      </div>
    </Card>
  );
}
