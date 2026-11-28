/**
 * Fieldset subcomponents for the 60-second privacy-first household profile form.
 */

"use client";

import React from "react";
import { Car, Home, Users } from "lucide-react";
import { COMMUTE_OPTIONS, HOME_TYPES, WINDOW_SEALS } from "@/constants/defaults";
import type { CommuteInfo, HomeInfo, HouseholdInfo } from "@/types";
import { Chip } from "./ui/Chip";
import { Input } from "./ui/Input";

export interface HouseholdFieldsProps {
  household: HouseholdInfo;
  onPatch: (patch: Partial<HouseholdInfo>) => void;
}

/**
 * Household composition and vulnerability inputs (adults, kids, elderly, respiratory).
 */
export const HouseholdFields = React.memo(function HouseholdFields({
  household,
  onPatch,
}: HouseholdFieldsProps) {
  return (
    <fieldset className="space-y-4 rounded-tile border border-border bg-surface-subtle p-5">
      <legend className="flex items-center gap-2.5 text-sm font-semibold text-ink">
        <Users className="h-4 w-4 text-primary" strokeWidth={1.75} aria-hidden="true" />
        <span>1. Who is at home?</span>
      </legend>

      <div className="grid grid-cols-2 gap-4">
        <Input
          id="household-adults"
          label="Adults"
          type="number"
          min={1}
          max={12}
          value={household.adults}
          onChange={(e) =>
            onPatch({ adults: Math.max(1, Math.min(12, Number(e.target.value) || 1)) })
          }
          className="tabular-nums font-semibold"
        />
        <Input
          id="household-kids"
          label="Children (0–14)"
          type="number"
          min={0}
          max={10}
          value={household.kids}
          onChange={(e) =>
            onPatch({ kids: Math.max(0, Math.min(10, Number(e.target.value) || 0)) })
          }
          className="tabular-nums font-semibold"
        />
      </div>

      {household.kids > 0 && (
        <Input
          id="household-kid-ages"
          label='Child age(s) (optional, e.g. "6" or "4, 9")'
          type="text"
          value={household.kidAges ?? ""}
          onChange={(e) => onPatch({ kidAges: e.target.value })}
          placeholder="e.g., 6"
        />
      )}

      <div className="flex flex-wrap gap-4 pt-1">
        <label className="inline-flex min-h-[28px] cursor-pointer items-center gap-2 text-[13px] font-medium text-ink-secondary">
          <input
            type="checkbox"
            checked={household.elderly}
            onChange={(e) => onPatch({ elderly: e.target.checked })}
            className="h-4 w-4 rounded border-border accent-primary focus:ring-primary/30"
          />
          <span>Elderly member (65+)</span>
        </label>
        <label className="inline-flex min-h-[28px] cursor-pointer items-center gap-2 text-[13px] font-medium text-ink-secondary">
          <input
            type="checkbox"
            checked={household.respiratory}
            onChange={(e) => onPatch({ respiratory: e.target.checked })}
            className="h-4 w-4 rounded border-border accent-primary focus:ring-primary/30"
          />
          <span>Asthma / respiratory sensitivity</span>
        </label>
      </div>
    </fieldset>
  );
});

export interface CommuteFieldsProps {
  commute: CommuteInfo;
  onPatch: (patch: Partial<CommuteInfo>) => void;
}

/**
 * Primary daily commute mode radiogroup and one-way distance slider.
 */
export const CommuteFields = React.memo(function CommuteFields({
  commute,
  onPatch,
}: CommuteFieldsProps) {
  return (
    <fieldset className="space-y-4 rounded-tile border border-border bg-surface-subtle p-5">
      <legend className="flex items-center gap-2.5 text-sm font-semibold text-ink">
        <Car className="h-4 w-4 text-primary" strokeWidth={1.75} aria-hidden="true" />
        <span>2. Primary daily commute</span>
      </legend>

      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Commute mode">
        {COMMUTE_OPTIONS.map((opt) => {
          const selected = commute.mode === opt.value;
          return (
            <Chip
              key={opt.value}
              role="radio"
              aria-checked={selected}
              selected={selected}
              onClick={() => onPatch({ mode: opt.value })}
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
            {commute.oneWayKm} km ({commute.oneWayKm * 2} km round-trip)
          </span>
        </div>
        <input
          id="commute-km-range"
          type="range"
          min={0}
          max={50}
          step={1}
          value={commute.oneWayKm}
          onChange={(e) => onPatch({ oneWayKm: Number(e.target.value) })}
          className="mt-2.5 h-2 w-full cursor-pointer accent-primary"
        />
      </div>
    </fieldset>
  );
});

export interface HomeFieldsProps {
  home: HomeInfo;
  onPatch: (patch: Partial<HomeInfo>) => void;
}

/**
 * Home type, window sealing, and existing HEPA purifier inputs.
 */
export const HomeFields = React.memo(function HomeFields({ home, onPatch }: HomeFieldsProps) {
  return (
    <fieldset className="space-y-4 rounded-tile border border-border bg-surface-subtle p-5">
      <legend className="flex items-center gap-2.5 text-sm font-semibold text-ink">
        <Home className="h-4 w-4 text-primary" strokeWidth={1.75} aria-hidden="true" />
        <span>3. Home type &amp; indoor filtration</span>
      </legend>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <div className="mb-1.5 text-[13px] font-medium text-ink-secondary">Home type</div>
          <div className="grid grid-cols-2 gap-2" role="group" aria-label="Home type">
            {HOME_TYPES.map((t) => {
              const active = home.type === t;
              return (
                <button
                  key={t}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onPatch({ type: t })}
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
          <div className="grid grid-cols-2 gap-2" role="group" aria-label="Window sealing">
            {WINDOW_SEALS.map((w) => {
              const active = home.windows === w;
              return (
                <button
                  key={w}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onPatch({ windows: w })}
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

      <label className="inline-flex min-h-[28px] cursor-pointer items-center gap-2 pt-1 text-[13px] font-medium text-ink-secondary">
        <input
          type="checkbox"
          checked={home.purifier}
          onChange={(e) => onPatch({ purifier: e.target.checked })}
          className="h-4 w-4 rounded border-border accent-primary focus:ring-primary/30"
        />
        <span>We already have a HEPA air purifier at home</span>
      </label>
    </fieldset>
  );
});
