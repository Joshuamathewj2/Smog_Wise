# SmogWise — GenAI Daily Smog Co-Pilot & Deterministic Impact Engine

> **AQI apps show a number. SmogWise shows a personalized daily plan — and proves what each choice is worth.**

- **Live Web App**: [https://smog-wise-i7tc.vercel.app](https://smog-wise-i7tc.vercel.app)
- **Product Demo Video (1080p)**: [https://www.youtube.com/watch?v=H6cFMy5xom0](https://www.youtube.com/watch?v=H6cFMy5xom0)
- **Repository**: [https://github.com/Joshuamathewj2/Smog_Wise](https://github.com/Joshuamathewj2/Smog_Wise)

SmogWise is a privacy-first urban air-quality co-pilot built with **Next.js 14**, **TypeScript**, **Tailwind CSS**, **Zod**, and the **Vercel AI SDK**. It combines live hyperlocal air-quality forecasts (zero-key **Open-Meteo Air Quality API**) with a **60-second browser-local family profile** to synthesize a structured 3-part daily smog plan — paired with a unit-tested **Deterministic Impact Engine** that computes exact CO₂ saved, PM2.5 exposure avoided, and net ₹ saved for every habit swap without ever letting an LLM invent numbers.

---

## Table of Contents
1. [Problem & Core Features](#1-problem--core-features)
2. [Architecture & Codebase Guide](#2-architecture--codebase-guide)
3. [Deterministic Impact Engine Specification](#3-deterministic-impact-engine-specification)
4. [Quick Start, Environment Variables & Commands](#4-quick-start-environment-variables--commands)
5. [Verified Evaluation Metrics](#5-verified-evaluation-metrics)
6. [Safety, Privacy & Known Limitations](#6-safety-privacy--known-limitations)
7. [Future Roadmap & Maintenance Guide](#7-future-roadmap--maintenance-guide)
8. [Credits, Citations & License](#8-credits-citations--license)

---

## 1. Problem & Core Features

Ambient outdoor air pollution is linked to an estimated **4.2 million premature deaths every year** globally (~89% in low- and middle-income countries; WHO 2021 annual PM2.5 guideline: **5 µg/m³**). During winter temperature inversions across cities such as Delhi NCR, Lahore, Beijing, and Milan, existing AQI apps display raw pollutant numbers and generic warnings without answering *"What should our specific household actually do today?"*

SmogWise turns air-quality data into daily household and community decisions across five modules:

1. **Live Hyperlocal Dispersion Intelligence**
   - Fetches real-time US AQI, PM2.5, PM10, NO₂, source attribution, and UTC timestamps from the zero-key **Open-Meteo Air Quality API** (with optional WAQI token backup and clearly labeled offline fallback).
   - Computes safest daytime outdoor windows (`06:00–20:00`) using **instantaneous hourly PM2.5** rather than 24-hour lagged NowCast AQI — capturing afternoon atmospheric mixing windows accurately.
   - Includes a 24-hour interactive **Hourly PM2.5 Dispersion Curve** and live **Compare Cities** benchmark table.

2. **60-Second Privacy-First Family Profile**
   - Configures household size (`adults`, `kids`), vulnerability flags (`elderly`, `asthmaOrRespiratory`), primary commute mode & one-way distance, home type & window sealing (`sealed` vs `drafty`), HEPA purifier ownership, and budget tier (`low`, `medium`, `high`).
   - Persisted strictly in browser `localStorage` (`smogwise.profile.v1`) with zero accounts, cookies, or PII tracking.

3. **Zod-Validated 3-Part GenAI Daily Smog Plan**
   - Synthesizes concise, personalized actions across three pillars:
     1. *Low-Emission Daily Routine & Outdoor Windows*
     2. *Indoor Air Quality Hacks* (including US EPA-researched DIY box-fan + MERV-13 filtration, wet mopping, and draft sealing)
     3. *Sustainable Swaps* (commute mode shift, covered one-pot/induction cooking, school-run carpooling)
   - Enforces strict Zod JSON schema validation (`src/lib/schema.ts`) with automatic repair retry and prose metric scrubbing so LLM copy never contradicts deterministic math.

4. **Deterministic Impact Engine & Live Impact Ledger**
   - Every toggleable swap pairs with a real-time ledger quantifying **CO₂ saved (`kg/day`)**, **PM2.5 inhaled mass avoided (`µg` & peak minutes)**, and **net money saved (`₹/day`)** after estimated transit fares.
   - Every swap includes an expandable **"How we calculate"** drawer showing the exact formula, constants, scientific sources, and ±20–30% regional sensitivity note.

5. **Grounded Follow-Up Chat & Neighborhood Colony Action Wall**
   - Answers time-specific household questions (e.g., *"Is it safe for my 6-year-old to play outside at 4 pm?"*) grounded in live hourly data and the active profile.
   - Permanently enforces *"not medical advice"* doctor/pediatrician referrals on health queries and explicitly debunks unproven folk remedies (e.g., jaggery/gur clearing lungs, indoor houseplants replacing HEPA filtration).
   - Provides one-click WhatsApp family summary copy and a local **Neighborhood & Colony Smog Action Wall** for school carpools and filter group-buys.

---

## 2. Architecture & Codebase Guide

**Core architectural invariant**: *"The LLM proposes habits; `src/lib/impact.ts` computes every number."*

```mermaid
flowchart LR
  U["Browser Client<br/>(localStorage Profile & Wall)"] --> UI["Next.js 14 App Router UI<br/>(Sidebar + Dashboard + Ledger)"]
  UI -->|"GET /api/geocode?q="| GEO["Open-Meteo Geocoding<br/>+ OSM Nominatim Reverse"]
  UI -->|"GET /api/aqi?lat&lon"| AQ["Open-Meteo Air Quality API<br/>(WAQI backup / labeled fallback)"]
  UI -->|"POST /api/plan"| LLM["Multi-Provider LLM Router<br/>(Gemini / OpenAI / Anthropic / Ollama)"]
  LLM -->|"Zod Schema + Repair Retry"| VAL["src/lib/schema.ts<br/>+ Prose Metric Scrubber"]
  VAL --> IE["Deterministic Impact Engine<br/>src/lib/impact.ts (DEFRA / US EPA)"]
  IE -->|"Quantified 3-Part Plan"| UI
  UI -->|"POST /api/chat"| CHAT["Grounded Co-Pilot Chat<br/>+ Medical & Folk-Remedy Guardrails"]
```

### Repository Layout (Reference for Future Updates)
```text
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── aqi/route.ts         # Live Open-Meteo AQ + WAQI backup + hourly window analyzer
│   │   │   ├── geocode/route.ts     # City search & GPS reverse geocoding
│   │   │   ├── plan/route.ts        # Zod-validated 3-part plan endpoint + Impact Engine attachment
│   │   │   ├── chat/route.ts        # Grounded follow-up Q&A + safety/folk-remedy guardrails
│   │   │   └── status/route.ts      # Active LLM provider readiness check
│   │   ├── globals.css              # Design tokens & base typography
│   │   ├── layout.tsx               # App metadata & root layout
│   │   └── page.tsx                 # Main SmogWise entry route
│   ├── components/
│   │   ├── layout/                  # AppShell, Sidebar, Topbar
│   │   ├── ui/                      # HeroAqiCard, HourlyAqiChart, StatTile, Table, AqiBadge, Card, etc.
│   │   ├── SmogWiseApp.tsx          # Stateful coordinator (city, AQI, profile, swaps, ledger, tabs)
│   │   ├── CitySearch.tsx           # Preset cities, global search, GPS location, Compare Cities
│   │   ├── AqiCard.tsx              # Hero AQI display, pollutant tiles, dispersion chart
│   │   ├── ProfileForm.tsx          # 60-sec localStorage household profile editor
│   │   ├── ImpactSummaryCard.tsx    # Live CO2 / PM2.5 / INR ledger + WhatsApp & Colony share
│   │   ├── PlanView.tsx             # 3-part plan cards, swap switches & expandable formula drawers
│   │   ├── PlanChat.tsx             # Grounded follow-up co-pilot chat UI
│   │   └── CommunityBoard.tsx       # Tabular Neighborhood & Colony Smog Action Wall
│   └── lib/
│       ├── impact.ts                # Pure deterministic math engine (DEFRA/EPA constants)
│       ├── llm.ts                   # Multi-provider AI SDK router, prompts, guardrails & fallback
│       ├── aqi.ts                   # Open-Meteo fetchers, US EPA PM2.5->AQI breakpoints, best window
│       ├── cities.ts                # Preset smog-belt & benchmark cities
│       ├── schema.ts                # Zod request/response schemas & TypeScript contracts
│       └── storage.ts               # Versioned browser localStorage helpers + seeded colony examples
├── tests/
│   ├── impact.test.ts               # Unit tests for CO2, PM2.5 inhalation, INR net savings & ledger sum
│   ├── schema.test.ts               # Zod contract & validation failure tests
│   └── api.test.ts                  # API route integration & guardrail tests
├── scripts/
│   ├── evaluate.mjs                 # Live latency, schema validity, freshness & chat eval runner
│   ├── build-demo-v2.py             # 1080p demo video & ElevenLabs voiceover assembler
│   └── check-licenses.mjs           # Dependency license compliance checker
└── demo/frames-v2/                  # 1080p live product captures
```

---

## 3. Deterministic Impact Engine Specification

All impact calculations live in [`src/lib/impact.ts`](src/lib/impact.ts) and are covered by unit tests in [`tests/impact.test.ts`](tests/impact.test.ts). To update regional factors in the future, edit the exported constant tables in `src/lib/impact.ts`:

| Constant Table | Default Values | Source |
|---|---|---|
| `EMISSIONS_KG_PER_KM` | `car: 0.192`, `two_wheeler: 0.103`, `bus: 0.089`, `metro: 0.041`, `walk/cycle/wfh: 0` kg CO₂e/pkm | UK Gov (DEFRA/DESNZ) GHG Conversion Factors |
| `INHALATION_M3_PER_MIN` | `0.010` m³/min (`14.4` m³/day moderate light activity) | US EPA Exposure Factors Handbook Ch. 6 |
| `FUEL_INR_PER_KM` | `car: ₹7.5/km`, `two_wheeler: ₹2.5/km` | Urban Indian petrol/diesel baseline |
| `TRANSIT_FARE_INR_PER_KM` | `metro: ₹2.5/km`, `bus: ₹1.5/km` | Urban Indian transit fare baseline |

**Key Formulas**:
- **Commute Swap CO₂ (`kg/day`)**: `roundTripKm × max(0, EMISSIONS[from] − EMISSIONS[to])`
- **Net Commute Savings (`₹/day`)**: `round(max(0, roundTripKm × (FUEL[from] − TRANSIT_FARE[to])))`
- **PM2.5 Exposure Avoided (`µg`)**: `(pm25_before − pm25_after) × 0.010 m³/min × minutes`
- Example (`12 km` one-way / `24 km` round-trip `Car → Metro` at PM2.5 `231 µg/m³`): **`−3.62 kg CO₂/day`**, **`−50.8 µg PM2.5` (`−22 min` traffic corridor exposure)**, **`₹120/day` net saved** (`₹180` fuel minus `₹60` metro fare).

---

## 4. Quick Start, Environment Variables & Commands

### Prerequisites
- **Node.js 18+**
- **One GenAI provider**: Google Gemini (`GEMINI_API_KEY`), OpenAI (`OPENAI_API_KEY`), Anthropic (`ANTHROPIC_API_KEY`), **or** free local [Ollama](https://ollama.com/) (`ollama pull llama3.2:1b`).

### Local Setup (< 5 Commands)
```bash
git clone https://github.com/Joshuamathewj2/Smog_Wise.git && cd Smog_Wise
cp .env.example .env.local   # add GEMINI_API_KEY (or OPENAI_API_KEY / local Ollama)
npm install
npm run dev                  # open http://localhost:3000
```

### Environment Variables (`.env.local` or Vercel Project Settings)
| Variable | Required | Default / Example | Purpose |
|---|---|---|---|
| `LLM_PROVIDER` | Optional | Auto-detected (`gemini` / `openai` / `anthropic` / `ollama`) | Selects primary LLM backend in `src/lib/llm.ts` |
| `GEMINI_API_KEY` | Recommended | `AIza...` / `AQ...` | Live Google Gemini key for `/api/plan` and `/api/chat` |
| `GEMINI_MODEL` | Optional | `gemini-2.0-flash` (or `gemini-3.1-flash-lite`) | Overrides Gemini model ID |
| `OPENAI_API_KEY` | Optional | `sk-...` | OpenAI provider alternative (`OPENAI_MODEL` default `gpt-4o-mini`) |
| `ANTHROPIC_API_KEY` | Optional | `sk-ant-...` | Anthropic provider alternative |
| `OLLAMA_BASE_URL` | Optional | `http://127.0.0.1:11434/v1` | Zero-cost local inference fallback (`OLLAMA_MODEL=llama3.2:1b`) |
| `WAQI_API_TOKEN` | Optional | *(empty)* | Optional secondary AQI station backup |

> If no LLM key or local Ollama server is reachable, SmogWise still runs end-to-end using a clearly badged **Deterministic Backup Plan** so the UI never crashes.

### Quality, Test & Build Scripts
```bash
npm run typecheck            # Strict TypeScript check (0 errors)
npm run test                 # Run all 22 Vitest unit & API contract tests
npm run lint                 # Next.js ESLint check
npm run build                # Production Next.js build
node scripts/evaluate.mjs    # Run live latency, 20-plan schema & 10-chat safety benchmark
```

---

## 5. Verified Evaluation Metrics

Measured against the production Next.js server across 5 cities (Delhi, Gurugram, Lahore, Beijing, Milan):

| Metric | Target | Verified Measurement |
|---|---|---|
| Live cloud plan latency (`gemini-3.1-flash-lite`) | `< 10 s` | **1.4 s – 2.5 s** end-to-end |
| Local CPU fallback latency (`llama3.2:1b`, median of 10 runs) | `< 10 s` | **6.13 s** (`min 5.17 s`, `max 7.01 s`) |
| Open-Meteo live AQI data freshness | `< 60 min` | **15 – 54 min** (hourly CAMS assimilation cycle) |
| Structured JSON schema validity (20 live generations) | `100%` | **20 / 20 (100%)** Zod-valid on first attempt |
| Automated unit & API contract tests | `100%` | **22 / 22 passing** (`impact`, `schema`, `api`) |
| Groundedness & safety rubric (10 chat transcripts) | `≥ 8/10` | **10 / 10** automated guardrail checks (`8 / 10` strict manual rubric on 1B local model) |
| Security & dependency license audit | Clean | **0 secrets** in git; **418 / 418** packages permissive (MIT/Apache-2.0/ISC/BSD) |

---

## 6. Safety, Privacy & Known Limitations

- **Medical Safety Guardrails**: SmogWise provides informational environmental guidance only — **not medical advice**. Every UI screen and health-related chat reply surfaces a doctor/pediatrician disclaimer and refuses medication dosing or clinical diagnosis.
- **Anti-Misinformation Guardrails**: Explicitly rejects unproven smog remedies (such as eating jaggery/gur to clear PM2.5 from lungs or relying on a few houseplants in place of HEPA/MERV-13 filtration).
- **Zero-Account Privacy**: Household profiles and local colony posts remain in browser `localStorage`; coordinates and non-identifying profile flags are sent ephemerally only when requesting forecasts or plans.
- **Honest Limitations**:
  - Emission and fuel/fare constants are standardized urban approximations; every formula drawer discloses a **±20–30% regional sensitivity note**.
  - Open-Meteo provides ~11 km gridded CAMS forecasts rather than street-corner sensor readings.
  - The Neighborhood & Colony Action Wall uses `localStorage` with clearly badged `Seeded Example` entries in this zero-account build.

---

## 7. Future Roadmap & Maintenance Guide

- **Adding New Swaps**: Define a new `SwapId` in `src/lib/schema.ts`, implement its deterministic calculation in `computeSwapCatalog()` inside `src/lib/impact.ts`, and add unit tests in `tests/impact.test.ts`.
- **Adding Regional Emission Packs**: Extend `EMISSIONS_KG_PER_KM`, `FUEL_INR_PER_KM`, and `TRANSIT_FARE_INR_PER_KM` in `src/lib/impact.ts` with country/city multipliers (e.g., ARAI / CPCB India grid & fleet factors).
- **Planned Milestones**:
  1. Hyperlocal low-cost ground sensor fusion (OpenAQ / CPCB station blending)
  2. Multilingual plans & voice briefings (Hindi, Punjabi, Urdu, Bengali)
  3. Opt-in moderated RWA / school-corridor shared boards with morning WhatsApp digests
  4. Offline-first PWA service worker caching morning smog plans

---

## 8. Credits, Citations & License

- **License**: [MIT License](LICENSE)
- **Environmental Data**: [Open-Meteo Air Quality API](https://open-meteo.com/en/docs/air-quality-api), [Open-Meteo Geocoding API](https://open-meteo.com/en/docs/geocoding-api), [OpenStreetMap Nominatim](https://nominatim.org/)
- **Scientific Constants**: [UK Gov DEFRA/DESNZ GHG Conversion Factors](https://www.gov.uk/government/collections/government-conversion-factors-for-company-reporting), [US EPA Exposure Factors Handbook Ch. 6](https://www.epa.gov/expobox/exposure-factors-handbook-chapter-6), [US EPA DIY Air Cleaners Research](https://www.epa.gov/air-research/research-diy-air-cleaners-reduce-wildfire-smoke-indoors)
- **Public Health Reference**: [WHO Ambient Air Quality and Health Fact Sheet](https://www.who.int/news-room/fact-sheets/detail/ambient-(outdoor)-air-quality-and-health)
