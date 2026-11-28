/**
 * Tabular neighborhood and colony smog action wall with browser-local anonymous posting.
 */

"use client";

import React, { useState } from "react";
import { Plus, ThumbsUp, Users } from "lucide-react";
import { COMMUNITY_CATEGORY_LABELS } from "@/constants/defaults";
import type { CommunityTip, CommunityTipCategory, NewCommunityTipInput } from "@/types";
import { Button } from "./ui/Button";
import { CardHeader } from "./ui/Card";
import { PillBadge } from "./ui/Chip";
import { Input, Select } from "./ui/Input";
import {
  TableBody,
  TableCard,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "./ui/Table";

export interface CommunityBoardProps {
  city: string;
  tips: CommunityTip[];
  onAddTip: (tip: NewCommunityTipInput) => void;
  onUpvote: (id: string) => void;
}

/**
 * Tabular neighborhood & colony smog action wall with anonymous local posting and upvoting.
 */
export const CommunityBoard = React.memo(function CommunityBoard({
  city,
  tips,
  onAddTip,
  onUpvote,
}: CommunityBoardProps) {
  const [colony, setColony] = useState("");
  const [category, setCategory] = useState<CommunityTipCategory>("carpool");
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
    <TableCard
      ariaLabel="Community and Colony Smog Action Wall"
      header={
        <CardHeader
          icon={<Users className="h-5 w-5" strokeWidth={1.75} />}
          title="Neighborhood & Colony Smog Action Wall"
          subtitle="Collective low-emission habits and alerts for RWAs, school parent groups, and apartment blocks. Stored locally in this browser (seed posts are clearly labeled as examples)."
        />
      }
      footer={
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="text-sm font-semibold text-ink">
            Post a colony tip or carpool offer (anonymous, no PII)
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <Input
              id="community-colony-input"
              label="Colony / School Area"
              type="text"
              value={colony}
              onChange={(e) => setColony(e.target.value)}
              placeholder="e.g. Sector 15, Vasant Kunj"
            />
            <Select
              id="community-category-select"
              label="Category"
              aria-label="Community tip category"
              value={category}
              onChange={(e) => setCategory(e.target.value as CommunityTip["category"])}
            >
              <option value="carpool">Colony Carpool</option>
              <option value="school-timing">School Run</option>
              <option value="indoor-hack">Indoor Hack</option>
              <option value="errand-batch">Errand Batch</option>
            </Select>
            <div className="flex items-end">
              <Button
                type="submit"
                variant="primary"
                size="md"
                disabled={tipText.trim().length < 8}
                className="w-full"
              >
                <Plus className="h-4 w-4" strokeWidth={1.75} />
                <span>Add to Wall</span>
              </Button>
            </div>
          </div>
          <Input
            id="community-tip-input"
            label="Community Action or Tip"
            type="text"
            value={tipText}
            onChange={(e) => setTipText(e.target.value)}
            placeholder='e.g. "Sharing 8:00 AM school drop-off from Block C to DPS — saves 1 car trip daily"'
          />
        </form>
      }
    >
      <TableHead>
        <tr>
          <TableHeaderCell>Colony &amp; City</TableHeaderCell>
          <TableHeaderCell>Category</TableHeaderCell>
          <TableHeaderCell>Action &amp; Impact</TableHeaderCell>
          <TableHeaderCell>Origin</TableHeaderCell>
          <TableHeaderCell className="text-right">Upvotes</TableHeaderCell>
        </tr>
      </TableHead>
      <TableBody>
        {tips.map((item) => (
          <TableRow key={item.id}>
            <TableCell className="whitespace-nowrap">
              <div className="font-semibold text-ink">{item.colony}</div>
              <div className="text-xs text-ink-secondary">{item.city}</div>
            </TableCell>
            <TableCell className="whitespace-nowrap">
              <PillBadge tone="success">{COMMUNITY_CATEGORY_LABELS[item.category]}</PillBadge>
            </TableCell>
            <TableCell className="min-w-[280px] max-w-xl">
              <p className="text-sm leading-relaxed text-ink">{item.tip}</p>
            </TableCell>
            <TableCell className="whitespace-nowrap">
              {item.isExample ? (
                <PillBadge tone="neutral">Seeded Example</PillBadge>
              ) : (
                <PillBadge tone="primary">Your Family</PillBadge>
              )}
            </TableCell>
            <TableCell className="whitespace-nowrap text-right">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => onUpvote(item.id)}
                aria-label={`Upvote tip from ${item.colony}`}
              >
                <ThumbsUp className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span className="tabular-nums">{item.upvotes}</span>
              </Button>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </TableCard>
  );
});
