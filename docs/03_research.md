# 03 — Research (Phase 2) — Citations Verified (2026-11-27)

## Existing solutions & the gap
| Solution | What it does | What it lacks |
|---|---|---|
| AQICN / WAQI app | AQI map + forecast | No lifestyle routines, no impact math, no GenAI personalization |
| IQAir / Plume | AQI + health recs | Generic tips, not per-family, no emissions impact |
| SAFAR / Sameer (gov) | City monitoring | Data only; no action layer |
| ChatGPT/Claude generic | Answers if asked | No live location AQI, no structured plan, no verification, hallucination risk |

**GAP**: No consumer product fuses (live hyperlocal AQ) × (family lifestyle profile) × (GenAI daily routine generation) × (quantified per-choice impact). That intersection is our wedge.

## Data & API sources (verified live)
- **Open-Meteo Air Quality API** — free for non-commercial, no API key, hourly & current PM2.5/PM10/NO₂/O₃ + US AQI, global coverage. Verified live during dev & eval. https://open-meteo.com/en/docs/air-quality-api (primary choice: zero-key = zero demo risk)
- **Open-Meteo Geocoding API** — free city name → lat/lon, no key. https://open-meteo.com/en/docs/geocoding-api
- **WAQI API** — token-based backup (`WAQI_TOKEN` in env). https://aqicn.org/api/
- **OpenStreetMap Nominatim** — reverse geocoding for browser "Use my location". https://nominatim.org/

## Impact calculation & health sources (verified)
- **UK Government (DEFRA/DESNZ) GHG Conversion Factors**: passenger-km transport emissions (`kg CO₂e/pkm`). SmogWise uses exact documented `docs/06` baseline factors (`car: 0.192`, `bike: 0.084`, `bus: 0.105`, `metro: 0.041`, `walk/cycle: 0`) and LPG factor (`0.214 kg CO₂e/kWh`), noting 2025/2026 UK average car updates (~0.166–0.167 kg/vkm) and ±20–30% regional sensitivity for Indian fleet/grid mix. https://www.gov.uk/government/collections/government-conversion-factors-for-company-reporting
- **World Health Organization (WHO) — Ambient (Outdoor) Air Quality and Health Fact Sheet**: ambient air pollution causes an estimated **4.2 million premature deaths/year** worldwide (~89% in low- and middle-income countries; ~99% of global population lives in areas exceeding WHO guidelines); updated 2021 WHO PM2.5 annual guideline is **5 µg/m³**. https://www.who.int/news-room/fact-sheets/detail/ambient-(outdoor)-air-quality-and-health
- **US EPA Exposure Factors Handbook (Chapter 6: Inhalation Rates)**: adult mean daily inhalation ~15–16 m³/day (~0.010–0.011 m³/min daily average; ~0.005 m³/min resting; higher during vigorous play/cycling). SmogWise uses `0.010 m³/min` with explicit sensitivity note. https://www.epa.gov/expobox/exposure-factors-handbook-chapter-6
- **US EPA DIY Air Cleaners Research**: supports MERV-13 / box-fan filtration (Corsi-Rosenthal style) for reducing indoor PM2.5 during severe smoke/smog events when commercial purifiers are unaffordable. https://www.epa.gov/air-research/research-diy-air-cleaners-reduce-wildfire-smoke-indoors

## Key design decisions from research
- Use **Open-Meteo as primary** because no key removes a whole risk class in a demo; optimize outdoor window selection by **instantaneous hourly PM2.5** (not 24-hour lagged NowCast AQI).
- GenAI must output **structured JSON** validated by Zod (with auto-repair retry) — never raw free text — for reliability and testability.
- Impact math lives in a **deterministic calculator module** (`src/lib/impact.ts`, unit-tested), not in the LLM, so numbers are reproducible and defensible.
