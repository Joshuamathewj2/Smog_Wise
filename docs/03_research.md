# 03 — Research (Phase 2)

> Verify every link before citing in the final submission. Flagged items are unverified-from-memory.

## Existing solutions & the gap
| Solution | What it does | What it lacks |
|---|---|---|
| AQICN / WAQI app | AQI map + forecast | No lifestyle routines, no impact math, no GenAI personalization |
| IQAir / Plume | AQI + health recs | Generic tips, not per-family, no emissions impact |
| SAFAR / Sameer (gov) | City monitoring | Data only; no action layer |
| ChatGPT/Claude generic | Answers if asked | No live location AQI, no structured plan, no verification, hallucination risk |

**GAP**: No consumer product fuses (live hyperlocal AQ) × (family lifestyle profile) × (GenAI daily routine generation) × (quantified per-choice impact). That intersection is our wedge.

## Data & API sources
- **Open-Meteo Air Quality API** — free for non-commercial, no API key, hourly PM2.5/PM10/NO₂/O₃/CO + pollen, global coverage. https://open-meteo.com/en/docs/air-quality-api (primary choice: zero-key = zero demo risk)
- **WAQI API** — token required, community stations. https://aqicn.org/api/ (backup)
- **OpenWeather Air Pollution API** — key required. https://openweathermap.org/api/air-pollution (backup)
- **Open-Meteo Geocoding** — free city name → lat/lon, no key. https://open-meteo.com/en/docs/geocoding-api
- **Nominatim / geojs** — free geolocation fallback for "use my location".

## Impact calculation sources (documented constants)
- UK DEFRA GHG conversion factors (kg CO₂e per passenger-km by mode): car ~0.19, bus ~0.10, rail/metro ~0.03–0.05, walk/cycle ~0. https://www.gov.uk/government/collections/government-conversion-factors-for-company-reporting (verify current table)
- WHO ambient air pollution fact sheet: PM2.5 linked to ~4.2M premature deaths/yr; no safe threshold below guideline 5 µg/m³ annual. https://www.who.int/news-room/fact-sheets/detail/ambient-(outdoor)-air-quality-and-health (verify)
- Our World in Data — air pollution exposure stats. https://ourworldindata.org/air-pollution (verify specific figures)

## Key design decisions from research
- Use **Open-Meteo as primary** because no key removes a whole risk class in a demo.
- GenAI must output **structured JSON** (routines, swaps, impacts) rendered by the UI — never raw free text — for reliability and testability.
- Impact math lives in a **deterministic calculator module** (tested), not in the LLM, so numbers are reproducible and defensible.
