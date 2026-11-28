/**
 * Default household profiles, localStorage keys, UI options, and seeded colony examples.
 */

import type {
  BudgetTier,
  CommuteMode,
  CommunityTip,
  CommunityTipCategory,
  HomeType,
  LifestyleProfile,
  WindowSeal,
} from "@/types";

export const PROFILE_STORAGE_KEY = "smogwise_profile_v1";
export const COMMUNITY_STORAGE_KEY = "smogwise_community_v1";
export const MAX_COMMUNITY_TIPS = 12;

export const DEMO_FAMILY_PROFILE: LifestyleProfile = {
  city: "Delhi",
  country: "India",
  lat: 28.6139,
  lon: 77.209,
  household: {
    adults: 2,
    kids: 1,
    kidAges: "6",
    elderly: false,
    respiratory: false,
  },
  commute: {
    mode: "car",
    oneWayKm: 12,
  },
  home: {
    type: "apartment",
    windows: "drafty",
    purifier: false,
  },
  budget: "medium",
};

export const COMMUTE_OPTIONS: readonly { value: CommuteMode; label: string }[] = [
  { value: "car", label: "Car" },
  { value: "bike", label: "Two-wheeler" },
  { value: "bus", label: "Bus" },
  { value: "metro", label: "Metro" },
  { value: "walk", label: "Walk" },
  { value: "cycle", label: "Cycle" },
  { value: "wfh", label: "WFH" },
];

export const BUDGET_OPTIONS: readonly { value: BudgetTier; label: string }[] = [
  { value: "low", label: "Low (DIY)" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "Flexible" },
];

export const HOME_TYPES: readonly HomeType[] = ["apartment", "house"];
export const WINDOW_SEALS: readonly WindowSeal[] = ["sealed", "drafty"];

export const COMMUNITY_CATEGORY_LABELS: Record<CommunityTipCategory, string> = {
  carpool: "Colony Carpool",
  "indoor-hack": "Indoor Hack",
  "school-timing": "School Run",
  "errand-batch": "Errand Batch",
};

export const SEEDED_COMMUNITY_TIPS: CommunityTip[] = [
  {
    id: "seed-1",
    colony: "Vasant Kunj Sector B",
    city: "Delhi",
    authorLabel: "RWA Parent Group",
    category: "carpool",
    tip: "3-family morning school carpool along Nelson Mandela Marg cut 2 solo car runs daily — saving ~5.4 kg CO₂ every school day.",
    createdAt: "2026-11-26T08:00:00.000Z",
    isExample: true,
    upvotes: 14,
  },
  {
    id: "seed-2",
    colony: "DLF Phase 4 Block C",
    city: "Gurugram",
    authorLabel: "Resident Volunteer",
    category: "indoor-hack",
    tip: "Group-bought 20 MERV-13 filter sheets for DIY box-fan cleaners — brought per-flat cost down under ₹1,100.",
    createdAt: "2026-11-26T11:30:00.000Z",
    isExample: true,
    upvotes: 19,
  },
  {
    id: "seed-3",
    colony: "Indirapuram Shakti Khand",
    city: "NCR",
    authorLabel: "Apartment WhatsApp Admin",
    category: "school-timing",
    tip: "Shifted kids' colony park meetup from 17:30 evening peak to 12:30–14:00 afternoon dispersion window on weekends.",
    createdAt: "2026-11-26T14:00:00.000Z",
    isExample: true,
    upvotes: 11,
  },
  {
    id: "seed-4",
    colony: "Model Town Block D",
    city: "Lahore",
    authorLabel: "Colony Coordinator",
    category: "errand-batch",
    tip: "Neighbors pool Wednesday pharmacy + vegetable market pickups into one electric rickshaw run instead of 6 motorbike trips.",
    createdAt: "2026-11-26T16:15:00.000Z",
    isExample: true,
    upvotes: 9,
  },
];

export const REFERENCE_LINKS: readonly { label: string; href: string }[] = [
  { label: "Open-Meteo AQ", href: "https://open-meteo.com/en/docs/air-quality-api" },
  {
    label: "UK DEFRA Factors",
    href: "https://www.gov.uk/government/collections/government-conversion-factors-for-company-reporting",
  },
  {
    label: "WHO Air Quality",
    href: "https://www.who.int/news-room/fact-sheets/detail/ambient-(outdoor)-air-quality-and-health",
  },
];
