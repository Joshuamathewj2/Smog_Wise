# SmogWise — GenAI Daily Smog Co-Pilot & Deterministic Impact Engine

[![CI](https://github.com/Joshuamathewj2/Smog_Wise/actions/workflows/ci.yml/badge.svg)](https://github.com/Joshuamathewj2/Smog_Wise/actions/workflows/ci.yml)

> **AQI apps show a number. SmogWise shows a personalized daily plan — and proves what each choice is worth.**

- **Live Web App**: [https://smog-wise-i7tc.vercel.app](https://smog-wise-i7tc.vercel.app)
- **Product Demo Video (1080p)**: [https://www.youtube.com/watch?v=8rYle8I_zoc](https://www.youtube.com/watch?v=8rYle8I_zoc)
- **Repository**: [https://github.com/Joshuamathewj2/Smog_Wise](https://github.com/Joshuamathewj2/Smog_Wise)

SmogWise is a privacy-first urban air-quality co-pilot built with **Next.js 14**, **strict TypeScript**, **Tailwind CSS**, **Zod**, and the **Vercel AI SDK**. It combines live hyperlocal air-quality forecasts (zero-key **Open-Meteo Air Quality API**) with a **60-second browser-local family profile** to synthesize a structured 3-part daily smog plan — paired with a unit-tested **Deterministic Impact Engine** that computes exact CO₂ saved, PM2.5 exposure avoided, and net ₹ saved for every habit swap without ever letting an LLM invent numbers.

---

## Table of Contents
1. [Problem & Core Features](#1-problem--core-features)
2. [Architecture & SOLID Codebase Guide](#2-architecture--solid-codebase-guide)
3. [Security Hardening](#3-security-hardening)
4. [Accessibility (WCAG 2.2 AA)](#4-accessibility-wcag-22-aa)
5. [Testing & Coverage](#5-testing--coverage)
6. [Deterministic Impact Engine Specification](#6-deterministic-impact-engine-specification)
7. [Quick Start, Environment Variables & Commands](#7-quick-start-environment-variables--commands)
8. [Verified Evaluation Metrics](#8-verified-evaluation-metrics)
9. [Safety, Privacy & Known Limitations](#9-safety-privacy--known-limitations)
10. [Credits, Citations & License](#10-credits-citations--license)

---

## 1. Problem & Core Features

Ambient outdoor air pollution is linked to an estimated **4.2 million premature deaths every year** globally (~89% in low- and middle-income countries; WHO 2021 annual PM2.5 guideline: **5 µg/m³**). During winter temperature inversions across cities such as Delhi NCR, Lahore, Beijing, and Milan, existing AQI apps display raw pollutant numbers and generic warnings without answering *"What should our specific household actually do today?"*

SmogWise turns air-quality data into daily household and community decisions across five modules:

1. **Live Hyperlocal Dispersion Intelligence**: Real-time US AQI, PM2.5, PM10, NO₂, source attribution, and timestamps from **Open-Meteo Air Quality API** (optional WAQI backup + labeled offline fallback), plus safest daytime outdoor window (`07:00–19:00`) using instantaneous hourly PM2.5, a 24-hour **Hourly PM2.5 Dispersion Curve**, and a live **Compare Cities** benchmark table.
2. **60-Second Privacy-First Family Profile**: Household size (`adults`, `kids`, optional `kidAges`), vulnerability flags (`elderly`, `respiratory`), commute mode & distance, home type & window seal (`sealed` vs `drafty`), HEPA purifier ownership, and budget tier (`low`, `medium`, `high`) persisted locally in `localStorage` (`smogwise_profile_v1`) with zero accounts or tracking.
3. **Zod-Validated 3-Part GenAI Daily Smog Plan**: Synthesizes concise actions across *Low-Emission Daily Routine & Outdoor Windows*, *Indoor Air Quality Hacks* (including US EPA-researched DIY box-fan + MERV-13 filtration), and *Sustainable Swaps*, enforced by strict Zod schemas with automatic single-retry repair and prose metric scrubbing.
4. **Deterministic Impact Engine & Live Impact Ledger**: Toggleable swaps quantify **CO₂ saved (`kg/day`)**, **PM2.5 inhaled mass avoided (`µg` & peak minutes)**, and **net money saved (`₹/day`)** after transit fares, each with an expandable **"How we calculate"** formula drawer and ±20–30% regional sensitivity note.
5. **Grounded Follow-Up Chat & Neighborhood Colony Action Wall**: Answers household questions grounded in live hourly telemetry with permanent *"not medical advice"* referrals and anti-folk-remedy guardrails, plus WhatsApp summary copy and a local **Neighborhood & Colony Smog Action Wall**.

---

## 2. Architecture & SOLID Codebase Guide

**Core architectural invariants**:
- *"The LLM proposes habits; `src/lib/impact/` computes every number."*
- **Single Responsibility & Modularity**: Every file under `src/` is strictly **≤ 250 lines**, with [`src/components/SmogWiseApp.tsx`](src/components/SmogWiseApp.tsx) acting as a thin composition root (**141 lines**) wiring custom hooks to `React.memo`-wrapped presentational components.
- **Dependency Inversion**: Both the LLM layer (`LlmProvider` interface in [`src/types/llm.ts`](src/types/llm.ts)) and Air Quality layer (`AirQualityProvider` interface in [`src/types/aqi.ts`](src/types/aqi.ts)) depend on pure ports so providers can be swapped or injected directly in tests.
- **Strict TypeScript**: `strict`, `noImplicitAny`, `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch`, and `allowJs: false` enforced in [`tsconfig.json`](tsconfig.json) and CI.

```mermaid
flowchart LR
  U["Browser Client<br/>(localStorage Profile & Wall)"] --> UI["Next.js 14 App Router UI<br/>(Hooks + Memoized Components)"]
  UI -->|"GET /api/geocode"| SEC["withApiGuards<br/>(Rate Limit + 16KB Cap + Zod + Sanitize)"]
  UI -->|"GET /api/aqi"| SEC
  UI -->|"POST /api/plan"| SEC
  UI -->|"POST /api/chat"| SEC
  SEC --> AQ["AirQualityProvider<br/>(Open-Meteo / WAQI / Labeled Fallback)"]
  SEC --> LLM["LlmProvider Port<br/>(Gemini / OpenAI / Anthropic / Ollama)"]
  LLM -->|"Zod + Repair Retry"| VAL["src/lib/llm/parser.ts<br/>+ Prose Metric Scrubber"]
  VAL --> IE["Deterministic Impact Engine<br/>src/lib/impact/ (DEFRA / US EPA)"]
  IE -->|"Quantified 3-Part Plan"| UI
```

### Repository Layout
```text
├── .github/workflows/ci.yml        # GitHub Actions CI: typecheck → lint → test:coverage → build
├── .editorconfig                   # UTF-8, LF, 2-space indent, final newline
├── next.config.mjs                 # 6 HTTP security headers (CSP, HSTS, X-Frame-Options, etc.)
├── src/
│   ├── types/                      # Shared domain contracts (aqi, plan, chat, impact, llm)
│   ├── constants/                  # Centralized thresholds, defaults, impact factors, prompts, security
│   ├── hooks/                      # Custom hooks (useAqiData, usePlan, useChat, useCitySearch, useGeolocation, useLocalPreferences)
│   ├── app/
│   │   ├── api/
│   │   │   ├── aqi/route.ts        # Guarded live Open-Meteo AQ + WAQI backup + hourly analyzer
│   │   │   ├── geocode/route.ts    # Guarded city search & GPS reverse geocoding
│   │   │   ├── plan/route.ts       # Guarded Zod-validated 3-part plan + Impact Engine hydration
│   │   │   ├── chat/route.ts       # Guarded follow-up Q&A + medical & folk-remedy guardrails
│   │   │   └── health/route.ts     # Liveness health check
│   │   ├── globals.css             # Design tokens, .sr-only, :focus-visible, prefers-reduced-motion
│   │   ├── layout.tsx              # Root layout with Skip-to-main-content link & metadata
│   │   └── page.tsx                # Main SmogWise entry route
│   ├── components/
│   │   ├── layout/                 # AppShell (<main id="main-content">), Sidebar, Topbar
│   │   ├── ui/                     # HeroAqiCard, HourlyAqiChart, HourlyBarItem, AqiBadge, StatTile, Table, etc.
│   │   ├── SmogWiseApp.tsx         # Thin composition root (< 150 lines)
│   │   ├── CitySearch.tsx          # Autocomplete search, geolocation, preset chips
│   │   ├── CompareCitiesTable.tsx  # Global benchmark city switcher table
│   │   ├── AqiCard.tsx             # Hero AQI, pollutants, best/peak windows, 24h dispersion curve
│   │   ├── ProfileForm.tsx         # Privacy-first family profile shell
│   │   ├── ProfileSections.tsx     # Household, Commute, and Home fieldsets
│   │   ├── FamilyPlanSection.tsx   # Coordinates ProfileForm, ImpactSummaryCard, PlanView, PlanChat
│   │   ├── ImpactSummaryCard.tsx   # Live CO2 / PM2.5 / INR ledger + WhatsApp & Colony share
│   │   ├── PlanView.tsx & SwapCard.tsx # 3-part plan cards, keyboard swap switches & formula drawers
│   │   ├── PlanChat.tsx            # Grounded follow-up co-pilot chat UI
│   │   ├── CommunityBoard.tsx      # Neighborhood & Colony Smog Action Wall
│   │   ├── AboutMethodologyCard.tsx & ErrorRetryCard.tsx
│   └── lib/
│       ├── aqi/                    # classify.ts, openMeteo.ts, waqiBackup.ts, geocode.ts
│       ├── impact/                 # calculators.ts, lifestyleSwaps.ts, dispatcher.ts
│       ├── llm/                    # provider.ts (DI), prompts.ts, parser.ts, client.ts
│       ├── plan/                   # hydrateCompact.ts, hydrateRaw.ts, fallbackPlan.ts, chatGuardrails.ts
│       ├── security/               # rateLimit.ts, bodyLimit.ts, sanitize.ts, validate.ts, withApiGuards.ts
│       └── schemas.ts              # Zod request & LLM response contracts
└── tests/                          # 10 Vitest suites (jsdom, RTL, vitest-axe, API, hooks, security, lib)
```

---

## 3. Security Hardening

- **HTTP Security Headers** ([`next.config.mjs`](next.config.mjs), `poweredByHeader: false`):
  - `Content-Security-Policy`: `default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' https://air-quality-api.open-meteo.com https://geocoding-api.open-meteo.com https://nominatim.openstreetmap.org; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'`
  - `X-Frame-Options: DENY`
  - `X-Content-Type-Options: nosniff`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Permissions-Policy: camera=(), microphone=(), geolocation=(self), payment=()`
  - `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`
- **API Defense-in-Depth** ([`src/lib/security/`](src/lib/security/withApiGuards.ts)):
  - **Per-IP Sliding-Window Rate Limiting** with automatic stale-bucket pruning and `Retry-After` + `X-RateLimit-Remaining` headers (`60/min` `/api/aqi`, `45/min` `/api/geocode`, `20/min` `/api/plan`, `30/min` `/api/chat`).
  - **16 KB Request Body Limit**: Enforced on both `Content-Length` and actual UTF-8 stream byte length (`413 Payload Too Large`).
  - **Input Sanitization & Prompt-Injection Defense**: Strips control characters, caps lengths, neutralizes role/instruction override injections across user questions, chat history, and profile fields, and keeps untrusted user text strictly in the `user` message role.
  - **Strict Zod Validation & Safe Errors**: Rejects malformed query/body payloads with `400`, wrong HTTP verbs with `405` + `Allow`, and never leaks stack traces or secrets in `500` responses.

---

## 4. Accessibility (WCAG 2.2 AA)

SmogWise is built and automatically audited (`vitest-axe` / `axe-core`, **0 violations**) for WCAG 2.2 AA compliance:

- **Skip Navigation & Landmarks**: First focusable link (`Skip to main content`) jumps directly to `<main id="main-content" tabIndex={-1}>`, paired with semantic `<header>`, `<aside>`, uniquely labeled `<nav>`, and `<footer>` landmarks.
- **Accessible Data Visualizations**: [`HourlyAqiChart.tsx`](src/components/ui/HourlyAqiChart.tsx) marks decorative SVG curves `aria-hidden="true"` and provides a full `.sr-only` `<ul>` listing every hourly time, US AQI, severity label, and PM2.5 reading, plus keyboard-focusable bar buttons with `Escape`-dismissible tooltips.
- **Live Regions & Severe Alerts**: Severe/Hazardous AQI (`> 200`) renders `role="alert" aria-live="assertive"` while milder tiers use polite `role="status"`. Async AQI, plan, and chat regions expose `aria-live="polite"` and `aria-busy`.
- **Keyboard, Focus, Contrast & Motion**: Global `:focus-visible` high-contrast focus outlines (`#0F766E`), WCAG AA muted text contrast (`#5F6F82` on `#FFFFFF`), full `@media (prefers-reduced-motion: reduce)` handling, `Escape` dismissal for drawers/dropdowns/tooltips, and `AqiBadge` pairing semantic icons + text labels (never color alone).

---

## 5. Testing & Coverage

SmogWise runs **10 automated test suites (61 real behavioral tests)** using **Vitest**, **jsdom**, **React Testing Library**, **@testing-library/user-event**, and **vitest-axe** with V8 coverage thresholds enforced in [`vitest.config.ts`](vitest.config.ts) and [`.github/workflows/ci.yml`](.github/workflows/ci.yml):

| Layer | Statements | Branches | Functions | Lines |
|---|---|---|---|---|
| **Global (`src/`)** | **99.79%** | **92.01%** | **98.82%** | **99.79%** |
| API Routes (`src/app/api/*`) | 100% | 87.5%+ | 100% | 100% |
| Core Engines (`src/lib/{impact,llm,security,schemas}`) | 100% | 92%–100% | 100% | 100% |
| AQI & Plan Hydration (`src/lib/{aqi,plan}`) | 99.7% | 86%–91% | 100% | 99.7% |
| Custom Hooks (`src/hooks/*`) | 98.68% | 85.24% | 100% | 98.68% |
| Components (`src/components/*`) | 100% | 94.9%+ | 98%+ | 100% |

Run locally:
```bash
npm run test                 # Run all 61 unit, hook, component, API, security & axe tests
npm run test:coverage        # Run full suite with V8 text + LCOV coverage thresholds
```

---

## 6. Deterministic Impact Engine Specification

All impact calculations live in [`src/lib/impact/`](src/lib/impact/calculators.ts) with centralized constants in [`src/constants/impact.ts`](src/constants/impact.ts) and unit tests in [`tests/impact.test.ts`](tests/impact.test.ts):

| Constant Table | Default Values | Source |
|---|---|---|
| `EMISSION_FACTORS_KG_PER_KM` | `car: 0.192`, `bike: 0.103`, `bus: 0.089`, `metro: 0.041`, `walk/cycle/wfh: 0` kg CO₂e/pkm | UK Gov (DEFRA/DESNZ) GHG Conversion Factors |
| `ADULT_INHALATION_M3_PER_MIN` | `0.010` m³/min (`14.4` m³/day moderate light activity) | US EPA Exposure Factors Handbook Ch. 6 |
| `FUEL_COST_INR_PER_KM` | `car: ₹7.5/km`, `bike: ₹2.5/km` | Urban Indian petrol/diesel baseline |
| `TRANSIT_FARE_INR_PER_KM` | `metro: ₹2.5/km`, `bus: ₹1.5/km` | Urban Indian transit fare baseline |

**Key Formulas**:
- **Commute Swap CO₂ (`kg/day`)**: `roundTripKm × max(0, EMISSIONS[from] − EMISSIONS[to])`
- **Net Commute Savings (`₹/day`)**: `round(max(0, roundTripKm × (FUEL[from] − TRANSIT_FARE[to])))`
- **PM2.5 Exposure Avoided (`µg`)**: `(pm25_before − pm25_after) × 0.010 m³/min × minutes`
- Example (`12 km` one-way / `24 km` round-trip `Car → Metro` at PM2.5 `231 µg/m³`): **`−3.62 kg CO₂/day`**, **`−50.8 µg PM2.5` (`−22 min` traffic corridor exposure)**, **`₹120/day` net saved**.

---

## 7. Quick Start, Environment Variables & Commands

### Prerequisites
- **Node.js 20+ (LTS)**
- **One GenAI provider**: Google Gemini (`GEMINI_API_KEY`), OpenAI (`OPENAI_API_KEY`), Anthropic (`ANTHROPIC_API_KEY`), **or** free local [Ollama](https://ollama.com/) (`ollama pull llama3.2:1b`).

### Local Setup
```bash
git clone https://github.com/Joshuamathewj2/Smog_Wise.git && cd Smog_Wise
cp .env.example .env.local   # add GEMINI_API_KEY (or OPENAI_API_KEY / local Ollama)
npm ci
npm run dev                  # open http://localhost:3000
```

### Environment Variables (`.env.local` or Vercel Project Settings)
| Variable | Required | Default / Example | Purpose |
|---|---|---|---|
| `LLM_PROVIDER` | Optional | Auto-detected (`gemini` / `openai` / `anthropic` / `ollama`) | Selects primary LLM backend in `src/lib/llm/provider.ts` |
| `GEMINI_API_KEY` | Recommended | `AIza...` | Live Google Gemini key for `/api/plan` and `/api/chat` |
| `GEMINI_MODEL` | Optional | `gemini-2.0-flash` | Overrides Gemini model ID |
| `OPENAI_API_KEY` | Optional | `sk-...` | OpenAI provider alternative (`OPENAI_MODEL` default `gpt-4o-mini`) |
| `ANTHROPIC_API_KEY` | Optional | `sk-ant-...` | Anthropic provider alternative (`ANTHROPIC_MODEL` default `claude-3-5-haiku-latest`) |
| `OLLAMA_BASE_URL` | Optional | `http://127.0.0.1:11434/v1` | Zero-cost local inference fallback (`OLLAMA_MODEL=llama3.2:1b`) |
| `WAQI_TOKEN` | Optional | *(empty)* | Optional secondary WAQI station backup |

### Quality, Test & Build Scripts
```bash
npm run typecheck            # Strict TypeScript check (0 errors)
npm run lint                 # Next.js ESLint check (0 warnings)
npm run test                 # Run all 61 Vitest unit, hook, UI, security & axe tests
npm run test:coverage        # Run tests with V8 coverage enforcement
npm run build                # Production Next.js build
```

---

## 8. Verified Evaluation Metrics

Measured against the production Next.js server across 5 benchmark cities (Delhi, Gurugram, Lahore, Beijing, Milan):

| Metric | Target | Verified Measurement |
|---|---|---|
| Live cloud plan latency (`gemini-3.1-flash-lite`) | `< 10 s` | **1.4 s – 2.5 s** end-to-end |
| Local CPU fallback latency (`llama3.2:1b`, median of 10 runs) | `< 10 s` | **6.13 s** (`min 5.17 s`, `max 7.01 s`) |
| Open-Meteo live AQI data freshness | `< 60 min` | **15 – 54 min** (hourly CAMS assimilation cycle) |
| Structured JSON schema validity (20 live generations) | `100%` | **20 / 20 (100%)** Zod-valid on first attempt |
| Automated test suite & V8 line coverage | `≥ 95%` | **61 / 61 passing** · **99.79% lines / 98.82% funcs / 92.01% branches** |
| Automated WCAG 2.2 AA accessibility audit (`vitest-axe`) | `0 violations` | **0 violations** on full interactive app and hourly chart |
| Security & dependency license audit | Clean | **6 HTTP headers**, rate/body/prompt guards, **0 secrets** in git |

---

## 9. Safety, Privacy & Known Limitations

- **Medical Safety Guardrails**: Informational environmental guidance only — **not medical advice**. Every UI screen and health-related chat reply surfaces a doctor/pediatrician disclaimer and refuses medication dosing or diagnosis.
- **Anti-Misinformation Guardrails**: Explicitly rejects unproven smog remedies (jaggery/gur clearing PM2.5 from lungs, steam cures, or houseplants replacing HEPA/MERV-13 filtration).
- **Zero-Account Privacy**: Profiles and colony posts remain in browser `localStorage`; coordinates and non-identifying profile flags are sent ephemerally only when requesting forecasts or plans.
- **Honest Limitations**:
  - Emission and fuel/fare constants are standardized urban approximations (±20–30% regional sensitivity disclosed in every formula drawer).
  - Open-Meteo provides ~11 km gridded CAMS forecasts rather than street-corner sensor readings.
  - The Neighborhood & Colony Action Wall uses `localStorage` with clearly badged `Seeded Example` entries in this zero-account build.

---

## 10. Credits, Citations & License

- **License**: [MIT License](LICENSE)
- **Environmental Data**: [Open-Meteo Air Quality API](https://open-meteo.com/en/docs/air-quality-api), [Open-Meteo Geocoding API](https://open-meteo.com/en/docs/geocoding-api), [OpenStreetMap Nominatim](https://nominatim.org/)
- **Scientific Constants**: [UK Gov DEFRA/DESNZ GHG Conversion Factors](https://www.gov.uk/government/collections/government-conversion-factors-for-company-reporting), [US EPA Exposure Factors Handbook Ch. 6](https://www.epa.gov/expobox/exposure-factors-handbook-chapter-6), [US EPA DIY Air Cleaners Research](https://www.epa.gov/air-research/research-diy-air-cleaners-reduce-wildfire-smoke-indoors)
- **Public Health Reference**: [WHO Ambient Air Quality and Health Fact Sheet](https://www.who.int/news-room/fact-sheets/detail/ambient-(outdoor)-air-quality-and-health)
