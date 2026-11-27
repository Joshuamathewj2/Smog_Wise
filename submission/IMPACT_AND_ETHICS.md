# SmogWise — Impact & Ethics Statement

## 1. Societal & Environmental Impact
- **Direct household health-risk reduction**: Ambient (outdoor) air pollution causes an estimated **4.2 million premature deaths per year** globally, with **~89% occurring in low- and middle-income countries** (WHO Ambient Air Quality and Health Fact Sheet). In severe winter smog cities like Delhi NCR, Lahore, and Beijing, hourly PM2.5 fluctuates dramatically between evening/morning temperature inversions and afternoon dispersion windows (e.g., on 2026-11-27, live Open-Meteo Delhi PM2.5 swung from **261.7 µg/m³** at 23:00 down to **64.5 µg/m³** at 15:00 — a **4× difference**). SmogWise turns raw hourly dispersion curves into simple, time-shifted routines and low-cost indoor air quality hacks (e.g., US EPA-researched DIY MERV-13/HEPA box-fan filtration and wet mopping).
- **Making invisible emissions visible**: Urban smog is a collective-action problem. SmogWise pairs every GenAI-suggested lifestyle swap with a **deterministic Impact Card** showing exact CO₂ avoided, PM2.5 exposure avoided, and net money saved — e.g., swapping a 12 km one-way (24 km round-trip) car commute to metro saves **3.62 kg CO₂/day** (~79.6 kg over 22 winter smog workdays), avoids **22 minutes of road-corridor PM2.5 exposure**, and saves **₹120 net/day** after estimated metro fare (₹180 gross fuel saved).
- **Community multiplier**: Households can copy a plain-text WhatsApp family brief or post anonymized carpool/filter bulk-buy habits to the built-in **Neighborhood & Colony Smog Action Wall**, bridging individual routines to RWA and school-group collective action.

## 2. Fairness, Accessibility & Bias Mitigations
- **Regional emission-factor honesty**: Transport CO₂ factors use documented UK Government (DEFRA/DESNZ) conversion factors (`car: 0.192`, `bike: 0.084`, `bus: 0.105`, `metro: 0.041`, `walk/cycle: 0` kg CO₂e/pkm) and Indian urban fuel/fare baselines (`₹7.5/km` car fuel, `₹2.5/km` est. metro fare). Because vehicle fleets, occupancy, and electricity grids vary regionally, every Impact Card's **"How we calculate"** drawer explicitly discloses the formula, constants, source links, and a **±20–30% regional sensitivity note**. All constants live in one clean TypeScript file (`src/lib/impact.ts`) so local emission inventories can be swapped in without touching the LLM.
- **Economic inclusivity**: The 60-second profile explicitly captures `low` / `medium` / `high` budgets and whether the home owns a commercial purifier. Low-budget and no-purifier families receive practical DIY MERV-13 box-fan, wet-mopping, and draft-sealing guidance rather than unaffordable gadget upsells.
- **Accessibility & plain language**: High-contrast WCAG AA typography, semantic ARIA landmarks (`role="switch"`, `role="radiogroup"`, `aria-live="polite"`), keyboard-navigable controls, and calm, non-alarmist copy readable by non-technical parents.

## 3. Privacy-by-Design
- **Zero accounts & zero PII**: SmogWise requires no login, email, phone number, or tracking cookies.
- **Browser-local state**: Household lifestyle profiles and user-submitted community wall entries stay strictly inside the user's browser `localStorage`.
- **Ephemeral API calls**: City coordinates and non-identifying lifestyle settings (e.g., `2 adults, 1 kid, 12 km car`) are transmitted ephemerally solely to fetch live Open-Meteo AQ data and generate the current session's plan; nothing is persisted server-side.
- **No secret leakage**: API keys exist only in server-side environment variables (`.env.local` gitignored; `.env.example` placeholders only; automated git-history secret scan clean).

## 4. Honesty, Safety & Guardrails
- **Not medical advice**: Prominent disclaimers appear in the page footer, on every generated plan, and inside grounded chat answers whenever children, elderly members, asthma, or symptoms are mentioned — directing families to consult a physician or pediatrician.
- **Anti-folk-remedy guardrail**: Both the prompt and a deterministic server-side post-check (`applyChatGuardrails`) explicitly refuse unproven smog remedies (e.g., jaggery/gur, steam inhalation cures, onions, or houseplants as HEPA substitutes) and redirect users to evidence-based controls (fitted N95/KF94 masks, HEPA/MERV-13 filtration, exposure timing).
- **Zero LLM math**: The LLM proposes tailored routines and swap categories; the server strips accidental prose metric hallucinations (`sanitizeNoInventedMetrics`) and computes every impact figure deterministically via unit-tested `src/lib/impact.ts`.
- **Transparent fallback labeling**: If Open-Meteo or any configured LLM fails, SmogWise displays a prominent amber banner explicitly labeling fallback data/templates — never passing mocks off as live measurements or live LLM output.

## 5. Verified External Sources
- **World Health Organization (WHO)** — Ambient (outdoor) air quality and health fact sheet: https://www.who.int/news-room/fact-sheets/detail/ambient-(outdoor)-air-quality-and-health
- **UK Government (DEFRA/DESNZ)** — Greenhouse gas reporting conversion factors: https://www.gov.uk/government/collections/government-conversion-factors-for-company-reporting
- **US EPA** — Exposure Factors Handbook Chapter 6 (Inhalation Rates): https://www.epa.gov/expobox/exposure-factors-handbook-chapter-6
- **US EPA** — Research on DIY Air Cleaners to Reduce Smoke Indoors: https://www.epa.gov/air-research/research-diy-air-cleaners-reduce-wildfire-smoke-indoors
- **Open-Meteo** — Air Quality & Geocoding APIs: https://open-meteo.com/en/docs/air-quality-api
