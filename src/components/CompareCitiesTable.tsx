/**
 * Benchmark table for quick-switching across global smog cities and inspecting live AQI.
 */

"use client";

import React from "react";
import { ArrowLeftRight } from "lucide-react";
import { PRESET_SMOG_CITIES } from "@/constants/aqi";
import type { AqiData, CityResult } from "@/types";
import { AqiBadge } from "./ui/AqiBadge";
import { Button } from "./ui/Button";
import { CardHeader } from "./ui/Card";
import { PillBadge } from "./ui/Chip";
import { Skeleton } from "./ui/Skeleton";
import {
  TableBody,
  TableCard,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "./ui/Table";

export interface CompareCitiesTableProps {
  selectedCity: CityResult;
  aqi: AqiData | null;
  loadingAqi: boolean;
  onSelectCity: (city: CityResult) => void;
}

/**
 * Renders the Compare Cities directory table with live reading badges for the active city.
 */
export const CompareCitiesTable = React.memo(function CompareCitiesTable({
  selectedCity,
  aqi,
  loadingAqi,
  onSelectCity,
}: CompareCitiesTableProps) {
  return (
    <TableCard
      id="compare-cities"
      ariaLabel="Compare monitored smog cities"
      className="scroll-mt-24"
      header={
        <CardHeader
          icon={<ArrowLeftRight className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />}
          title="Compare Cities"
          subtitle="Switch between global smog benchmark cities to inspect live US AQI, PM2.5 dispersion, and best outdoor windows."
        />
      }
    >
      <TableHead>
        <tr>
          <TableHeaderCell>City</TableHeaderCell>
          <TableHeaderCell>Region</TableHeaderCell>
          <TableHeaderCell>Country</TableHeaderCell>
          <TableHeaderCell>Live Reading</TableHeaderCell>
          <TableHeaderCell className="text-right">Action</TableHeaderCell>
        </tr>
      </TableHead>
      <TableBody>
        {PRESET_SMOG_CITIES.map((city) => {
          const isCurrent = selectedCity.name.toLowerCase() === city.name.toLowerCase();
          return (
            <TableRow key={city.id}>
              <TableCell className="font-semibold text-ink">{city.name}</TableCell>
              <TableCell className="text-ink-secondary">{city.admin1 || "—"}</TableCell>
              <TableCell className="text-ink-secondary">{city.country}</TableCell>
              <TableCell>
                {isCurrent ? (
                  loadingAqi && !aqi ? (
                    <Skeleton className="h-6 w-28 rounded-full" />
                  ) : aqi ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <AqiBadge
                        aqiUS={aqi.aqiUS}
                        severity={aqi.category.severity}
                        label={aqi.category.label}
                        showValue
                      />
                      <span className="tabular-nums text-xs text-ink-secondary">
                        PM2.5 {aqi.pm25} µg/m³
                      </span>
                    </div>
                  ) : (
                    <span className="text-xs text-ink-secondary">Unavailable</span>
                  )
                ) : (
                  <span className="text-xs text-ink-secondary">Select to load live feed</span>
                )}
              </TableCell>
              <TableCell className="text-right">
                {isCurrent ? (
                  <PillBadge tone="success" dot>
                    Viewing
                  </PillBadge>
                ) : (
                  <Button
                    variant="secondary"
                    size="sm"
                    aria-label={`Load AQI for ${city.name}`}
                    onClick={() => {
                      onSelectCity(city);
                      document
                        .getElementById("dashboard")
                        ?.scrollIntoView({ behavior: "smooth", block: "start" });
                    }}
                  >
                    Load AQI
                  </Button>
                )}
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </TableCard>
  );
});
