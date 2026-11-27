"use client";

import { Car, Home, Loader2, ShieldCheck, Sparkles, Users, Wallet } from "lucide-react";
import type { BudgetTier, CommuteMode, HomeType, LifestyleProfile, WindowSeal } from "@/lib/types";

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
    <section
      aria-label="60-second family lifestyle profile"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-emerald-800">
            Step 2 · 60-Second Profile
          </span>
          <h2 className="mt-0.5 text-lg font-bold text-slate-900">
            How does your household live today?
          </h2>
          <p className="text-xs text-slate-500">
            Stored only in your browser (localStorage). Zero accounts, zero tracking.
          </p>
        </div>

        <button
          type="button"
          onClick={onLoadDemoPreset}
          className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-900 transition hover:bg-emerald-100"
        >
          Load Demo Family (Delhi, 1 kid age 6, 12 km car)
        </button>
      </div>

      <div className="mt-5 grid gap-5 md:grid-cols-2">
        {/* Q1: Household */}
        <div className="space-y-3 rounded-xl border border-slate-200/80 bg-slate-50/50 p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Users className="h-4 w-4 text-emerald-700" />
            1. Who is at home?
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs font-medium text-slate-700">
              Adults
              <input
                type="number"
                min={1}
                max={12}
                value={profile.household.adults}
                onChange={(e) =>
                  updateHousehold({ adults: Math.max(1, Math.min(12, Number(e.target.value) || 1)) })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-900"
              />
            </label>
            <label className="block text-xs font-medium text-slate-700">
              Children (0–14)
              <input
                type="number"
                min={0}
                max={10}
                value={profile.household.kids}
                onChange={(e) =>
                  updateHousehold({ kids: Math.max(0, Math.min(10, Number(e.target.value) || 0)) })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-900"
              />
            </label>
          </div>

          {profile.household.kids > 0 && (
            <label className="block text-xs font-medium text-slate-700">
              Child age(s) (optional, e.g. &quot;6&quot; or &quot;4, 9&quot;)
              <input
                type="text"
                value={profile.household.kidAges ?? ""}
                onChange={(e) => updateHousehold({ kidAges: e.target.value })}
                placeholder="e.g., 6"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900"
              />
            </label>
          )}

          <div className="flex flex-wrap gap-3 pt-1">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={profile.household.elderly}
                onChange={(e) => updateHousehold({ elderly: e.target.checked })}
                className="h-4 w-4 rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
              />
              Elderly member (65+)
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={profile.household.respiratory}
                onChange={(e) => updateHousehold({ respiratory: e.target.checked })}
                className="h-4 w-4 rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
              />
              Asthma / respiratory sensitivity
            </label>
          </div>
        </div>

        {/* Q2: Commute */}
        <div className="space-y-3 rounded-xl border border-slate-200/80 bg-slate-50/50 p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Car className="h-4 w-4 text-emerald-700" />
            2. Primary daily commute
          </div>

          <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Commute mode">
            {COMMUTE_OPTIONS.map((opt) => {
              const selected = profile.commute.mode === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => updateCommute({ mode: opt.value })}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                    selected
                      ? "bg-emerald-800 text-white shadow-sm"
                      : "border border-slate-200 bg-white text-slate-700 hover:border-emerald-600"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div className="pt-1">
            <div className="flex items-center justify-between text-xs font-medium text-slate-700">
              <label htmlFor="commute-km-range">One-way commute distance</label>
              <span className="font-mono font-bold text-emerald-900">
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
              className="mt-2 h-2 w-full cursor-pointer accent-emerald-700"
            />
          </div>
        </div>

        {/* Q3: Home & Indoor setup */}
        <div className="space-y-3 rounded-xl border border-slate-200/80 bg-slate-50/50 p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Home className="h-4 w-4 text-emerald-700" />
            3. Home type & indoor filtration
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="mb-1 text-xs font-medium text-slate-600">Home type</div>
              <div className="grid grid-cols-2 gap-1.5">
                {(["apartment", "house"] as HomeType[]).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => updateHome({ type: t })}
                    className={`rounded-lg px-2 py-1.5 text-xs font-semibold capitalize transition ${
                      profile.home.type === t
                        ? "bg-emerald-800 text-white"
                        : "border border-slate-200 bg-white text-slate-700 hover:border-emerald-600"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-1 text-xs font-medium text-slate-600">Windows</div>
              <div className="grid grid-cols-2 gap-1.5">
                {(["sealed", "drafty"] as WindowSeal[]).map((w) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => updateHome({ windows: w })}
                    className={`rounded-lg px-2 py-1.5 text-xs font-semibold capitalize transition ${
                      profile.home.windows === w
                        ? "bg-emerald-800 text-white"
                        : "border border-slate-200 bg-white text-slate-700 hover:border-emerald-600"
                    }`}
                  >
                    {w}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 pt-1 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={profile.home.purifier}
              onChange={(e) => updateHome({ purifier: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
            />
            We already have a HEPA air purifier at home
          </label>
        </div>

        {/* Q4: Budget & Build Button */}
        <div className="flex flex-col justify-between space-y-4 rounded-xl border border-slate-200/80 bg-slate-50/50 p-4">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Wallet className="h-4 w-4 text-emerald-700" />
              4. Household budget for smog gear
            </div>
            <div className="mt-2.5 grid grid-cols-3 gap-2">
              {(
                [
                  { v: "low", label: "Low (DIY)" },
                  { v: "medium", label: "Medium" },
                  { v: "high", label: "Flexible" },
                ] as Array<{ v: BudgetTier; label: string }>
              ).map((b) => (
                <button
                  key={b.v}
                  type="button"
                  onClick={() => onChange({ ...profile, budget: b.v })}
                  className={`rounded-lg px-2.5 py-2 text-xs font-semibold transition ${
                    profile.budget === b.v
                      ? "bg-emerald-800 text-white shadow-sm"
                      : "border border-slate-200 bg-white text-slate-700 hover:border-emerald-600"
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={onSubmit}
            disabled={loadingPlan || disabled}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-800 px-5 py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-emerald-900 disabled:opacity-60"
          >
            {loadingPlan ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Building personalized smog plan...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Build My Daily Smog Plan
              </>
            )}
          </button>
        </div>
      </div>

      <div className="mt-4 flex items-center gap-2 text-xs text-slate-500">
        <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-700" />
        <span>
          Privacy-first: your profile stays in your browser and is sent ephemerally only when
          generating your plan.
        </span>
      </div>
    </section>
  );
}
