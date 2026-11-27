"use client";

import { useState } from "react";
import { Plus, ThumbsUp, Users } from "lucide-react";
import type { CommunityTip } from "@/lib/types";

interface CommunityBoardProps {
  city: string;
  tips: CommunityTip[];
  onAddTip: (tip: Omit<CommunityTip, "id" | "createdAt" | "isExample" | "upvotes">) => void;
  onUpvote: (id: string) => void;
}

const CATEGORY_LABELS: Record<CommunityTip["category"], string> = {
  carpool: "Colony Carpool",
  "indoor-hack": "Indoor Hack",
  "school-timing": "School Run",
  "errand-batch": "Errand Batch",
};

export function CommunityBoard({ city, tips, onAddTip, onUpvote }: CommunityBoardProps) {
  const [colony, setColony] = useState("");
  const [category, setCategory] = useState<CommunityTip["category"]>("carpool");
  const [tipText, setTipText] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (tipText.trim().length < 8) return;
    onAddTip({
      colony: colony.trim() || `${city} Neighborhood`,
      city,
      authorLabel: "Local Family (Anonymous)",
      category,
      tip: tipText.trim(),
    });
    setTipText("");
  };

  return (
    <section
      aria-label="Community and Colony Smog Action Wall"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="rounded-xl bg-emerald-50 p-2 text-emerald-700">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Neighborhood &amp; Colony Smog Action Wall
            </h3>
            <p className="text-xs text-slate-500">
              Collective low-emission habits for RWAs, school parent groups, and apartment blocks.
              Stored locally in this browser demo (seed posts are clearly labeled as examples).
            </p>
          </div>
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {tips.map((item) => (
          <div
            key={item.id}
            className="flex flex-col justify-between rounded-xl border border-slate-200/90 bg-slate-50/70 p-4"
          >
            <div>
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-900">
                  {CATEGORY_LABELS[item.category]}
                </span>
                {item.isExample ? (
                  <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-medium text-slate-500">
                    Seeded Example
                  </span>
                ) : (
                  <span className="rounded-full bg-emerald-800 px-2 py-0.5 text-[10px] font-semibold text-white">
                    Your Family
                  </span>
                )}
              </div>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-800">{item.tip}</p>
            </div>

            <div className="mt-3 flex items-center justify-between border-t border-slate-200/60 pt-2.5 text-xs text-slate-500">
              <span>
                <strong className="text-slate-700">{item.colony}</strong> · {item.city}
              </span>
              <button
                type="button"
                onClick={() => onUpvote(item.id)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-700 hover:border-emerald-600 hover:text-emerald-800"
              >
                <ThumbsUp className="h-3 w-3" />
                {item.upvotes}
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Quick post form */}
      <form
        onSubmit={handleSubmit}
        className="mt-5 rounded-xl border border-slate-200 bg-slate-50/60 p-4"
      >
        <div className="text-xs font-bold uppercase tracking-wider text-slate-700">
          Post a colony tip or carpool offer (anonymous, no PII)
        </div>
        <div className="mt-2.5 grid gap-2.5 sm:grid-cols-3">
          <input
            type="text"
            value={colony}
            onChange={(e) => setColony(e.target.value)}
            placeholder="Colony / School area (e.g. Sector 15)"
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
          />
          <select
            aria-label="Community tip category"
            value={category}
            onChange={(e) => setCategory(e.target.value as CommunityTip["category"])}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
          >
            <option value="carpool">Colony Carpool</option>
            <option value="school-timing">School Run</option>
            <option value="indoor-hack">Indoor Hack</option>
            <option value="errand-batch">Errand Batch</option>
          </select>
          <button
            type="submit"
            disabled={tipText.trim().length < 8}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-800 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-900 disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" />
            Add to Wall
          </button>
        </div>
        <input
          type="text"
          value={tipText}
          onChange={(e) => setTipText(e.target.value)}
          placeholder='e.g. "Sharing 8:00 AM school drop-off from Block C to DPS — saves 1 car trip daily"'
          className="mt-2.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
        />
      </form>
    </section>
  );
}
