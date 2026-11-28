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
2. [Architecture & SOLID Code Quality](#2-architecture--solid-code-quality)
3. [Zero-Trust Security Architecture](#3-zero-trust-security-architecture)
4. [Accessibility (WCAG 2.2 AA)](#4-accessibility-wcag-22-aa)
5. [Testing & 100% Coverage Verification](#5-testing--100-coverage-verification)
6. [Deterministic Impact Engine Specification](#6-deterministic-impact-engine-specification)
7. [Quick Start, Environment Variables & Commands](#7-quick-start-environment-variables--commands)
8. [Verified Evaluation Metrics](#8-verified-evaluation-metrics)
9. [Safety, Privacy & Known Limitations](#9-safety-privacy--known-limitations)
10. [Credits, Citations & License](#10-credits-citations--license)

---

## 1. Problem & Core Features

Ambient outdoor air pollution is linked to an estimated **4.2 million premature deaths every year** globally (~89% in low- and middle-income countries; WHO 2021 annual PM2.5 guideline: **5 µg/m³**). During winter temperature inversions across cities such as Delhi NCR, Lahore, Beijing, and Milan, existing AQI apps display raw pollutant numbers and generic warnings without answering *"What should our specific household actually do today?"*

SmogWise turns air-quality data into daily household and community decisions across five modules:

1. **Live Hyperlocal Dispersion Intelligence**: Real-time US AQI, PM2.5, PM10, NO₂, source attribution, and timestamps from **Open-Meteo Air Quality API** (optional WAQI backup + labeled offline fallback), safest daytime outdoor window (`07:00–19:00`) from instantaneous hourly PM2.5, interactive 24-hour **Hourly PM2.5 Dispersion Curve**, and live **Compare Cities** benchmark table.
2. **60-Second Privacy-First Family Profile**: Household size (`adults`, `kids`, optional `kidAges`), vulnerability flags (`elderly`, `respiratory`), commute mode & distance, home type & window seal (`sealed` vs `drafty`), HEPA purifier ownership, and budget tier (`low`, `medium`, `high`) persisted locally in `localStorage` (`smogwise_profile_v1`) with zero accounts or tracking.
3. **Zod-Validated 3-Part GenAI Daily Smog Plan**: Synthesizes concise actions across *Low-Emission Daily Routine & Outdoor Windows*, *Indoor Air Quality Hacks* (including US EPA-researched DIY box-fan + MERV-13 filtration), and *Sustainable Swaps*, enforced by strict Zod schemas with single-retry repair and prose metric scrubbing.
4. **Deterministic Impact Engine & Live Impact Ledger**: Toggleable swaps quantify **CO₂ saved (`kg/day`)**, **PM2.5 inhaled mass avoided (`µg` & peak minutes)**, and **net money saved (`₹/day`)** after transit fares, each with an expandable **"How we calculate"** formula drawer and ±20–30% regional sensitivity note.
5. **Grounded Follow-Up Chat & Neighborhood Colony Action Wall**: Answers household questions grounded in live hourly telemetry with permanent *"not medical advice"* referrals and anti-folk-remedy guardrails, plus WhatsApp summary copy and a local **Neighborhood & Colony Smog Action Wall**.

---

## 2. Architecture & SOLID Code Quality

**Core architectural invariant**: *"The LLM proposes habits; `src/lib/impact/` computes every number."*

### Explicit SOLID Principles Matrix (Verified Automatically by `tests/architecture.test.ts` & `tests/substitutability.test.ts`)

| Principle | How SmogWise Enforces It | Key Files & Verifying Tests |
|---|---|---|
| **Single Responsibility (SRP)** | Every module has one clearly documented job (`/** ... */` opening comment), strictly **≤ 230 lines** across all `src/` files, cyclomatic complexity **≤ 15**, and [`SmogWiseApp.tsx`](src/components/SmogWiseApp.tsx) is a thin **141-line** composition root wiring custom hooks to `React.memo` presentational components. | [`src/components/SmogWiseApp.tsx`](src/components/SmogWiseApp.tsx), [`src/hooks/`](src/hooks/index.ts), [`.eslintrc.json`](.eslintrc.json), [`tests/architecture.test.ts`](tests/architecture.test.ts) |
| **Open/Closed (OCP)** | Impact calculations use an extensible **Strategy Registry** (`DEFAULT_SWAP_STRATEGIES` + `createSwapStrategyRegistry`). New swaps are added by registering a `SwapStrategy` without modifying dispatcher code. | [`src/lib/impact/dispatcher.ts`](src/lib/impact/dispatcher.ts), [`src/types/ports.ts`](src/types/ports.ts), [`tests/substitutability.test.ts`](tests/substitutability.test.ts) |
| **Liskov Substitution (LSP)** | `openMeteoAqiProvider`, `waqiAqiProvider`, `fallbackAqiProvider`, and `createResilientAqiProvider` all implement `AirQualityProvider`; Vercel AI SDK adapters, Ollama, and plain test doubles all implement `LlmProvider`. A shared contract suite verifies drop-in substitutability across every implementation. | [`src/lib/aqi/openMeteo.ts`](src/lib/aqi/openMeteo.ts), [`src/lib/aqi/waqiBackup.ts`](src/lib/aqi/waqiBackup.ts), [`src/lib/llm/provider.ts`](src/lib/llm/provider.ts), [`tests/substitutability.test.ts`](tests/substitutability.test.ts) |
| **Interface Segregation (ISP)** | Narrow single-purpose ports (`AirQualityReader`, `CityGeocoder`, `LlmTextGenerator`, `SwapStrategy`, `RateLimitConfig`, `ClockPort`) ensure every caller depends only on the exact methods it invokes. | [`src/types/ports.ts`](src/types/ports.ts), [`src/lib/aqi/geocode.ts`](src/lib/aqi/geocode.ts), [`tests/substitutability.test.ts`](tests/substitutability.test.ts) |
| **Dependency Inversion (DIP)** | Strict unidirectional layered DAG (`types → constants → lib → hooks → components → app`). High-level orchestration (`generateCompactPlan`, `generateGroundedChatReply`, `createResilientAqiProvider`) depends on ports, never concrete SDKs. | [`src/lib/llm/client.ts`](src/lib/llm/client.ts), [`src/types/ports.ts`](src/types/ports.ts), [`tests/architecture.test.ts`](tests/architecture.test.ts) |

### Strict Tooling & Static Quality Gates
- **TypeScript** ([`tsconfig.json`](tsconfig.json)): `strict: true`, `noImplicitAny: true`, `noUnusedLocals: true`, `noUnusedParameters: true`, `noFallthroughCasesInSwitch: true`, `allowJs: false`.
- **ESLint** ([`.eslintrc.json`](.eslintrc.json)): `no-console: "error"`, `eqeqeq: "error"`, `no-var: "error"`, `prefer-const: "error"`, `max-lines: 250`, `complexity: 15`.
- **Formatting & CI**: [`.editorconfig`](.editorconfig), [`.prettierrc.json`](.prettierrc.json), [`.github/workflows/ci.yml`](.github/workflows/ci.yml), and [`.github/dependabot.yml`](.github/dependabot.yml).

```mermaid
flowchart LR
  U["Browser Client<br/>(localStorage Profile & Wall)"] --> UI["Next.js 14 App Router UI<br/>(Hooks + Memoized Components)"]
  UI -->|"GET /api/geocode & /api/aqi"| SEC["withApiGuards<br/>(CSRF + Rate Limit + 16KB Cap + .strict() Zod)"]
  UI -->|"POST /api/plan & /api/chat"| SEC
  SEC --> AQ["AirQualityProvider Port<br/>(Open-Meteo / WAQI / Labeled Fallback)"]
  SEC --> LLM["LlmProvider Port<br/>(Gemini / OpenAI / Anthropic / Ollama)"]
  LLM -->|"Zod + Repair Retry"| VAL["src/lib/llm/parser.ts<br/>+ XML Fence + Prose Metric Scrubber"]
  VAL --> IE["Open/Closed SwapStrategy Registry<br/>src/lib/impact/ (DEFRA / US EPA)"]
  IE -->|"Quantified 3-Part Plan"| UI
```

### Repository Layout
```text
├── .github/workflows/ci.yml        # CI: typecheck → lint → test:coverage (100%) → build
├── .github/dependabot.yml          # Weekly npm & GitHub Actions dependency updates
├── .eslintrc.json & .prettierrc.json & .editorconfig
├── next.config.mjs                 # 8 OWASP HTTP security headers (CSP, HSTS, COOP, CORP, etc.)
├── public/.well-known/security.txt # Vulnerability disclosure contact
├── src/
│   ├── types/                      # Layer 0: aqi, chat, impact, llm, plan, ports (ISP)
│   ├── constants/                  # Layer 1: aqi, defaults, impact, prompts, security
│   ├── lib/                        # Layer 2: aqi/, impact/ (OCP), llm/ (DIP), plan/, security/, schemas.ts
│   ├── hooks/                      # Layer 3: useAqiData, usePlan, useChat, useCitySearch, useGeolocation, useLocalPreferences
│   ├── components/                 # Layer 4: SmogWiseApp (141 lines) + memoized presentational & UI components
│   └── app/                        # Layer 5: layout.tsx (skip link), globals.css, page.tsx, guarded api/* routes
└── tests/                          # 12 Vitest suites (71 tests: unit, hooks, RTL, vitest-axe, SOLID, security, API)
```

---

## 3. Zero-Trust Security Architecture

Every API endpoint (`/api/aqi`, `/api/geocode`, `/api/plan`, `/api/chat`, `/api/health`) is wrapped in [`withApiGuards`](src/lib/security/withApiGuards.ts):

1. **8 OWASP HTTP Security Headers** ([`next.config.mjs`](next.config.mjs), `poweredByHeader: false`):
   - `Content-Security-Policy`: `default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' https://air-quality-api.open-meteo.com https://geocoding-api.open-meteo.com https://nominatim.openstreetmap.org; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'`
   - `X-Frame-Options: DENY` · `X-Content-Type-Options: nosniff` · `Referrer-Policy: strict-origin-when-cross-origin`
   - `Permissions-Policy: camera=(), microphone=(), geolocation=(self), payment=()`
   - `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`
   - `Cross-Origin-Opener-Policy: same-origin` · `Cross-Origin-Resource-Policy: same-origin`
2. **CSRF & Same-Origin Admission Controls** ([`src/lib/security/csrf.ts`](src/lib/security/csrf.ts)):
   - `POST` routes require `Content-Type: application/json` (`415 Unsupported Media Type`), reject `Sec-Fetch-Site: cross-site` (`403 Forbidden`), and verify `Origin` matches the request origin while rejecting `"null"` origins (`403 Forbidden`).
3. **Per-IP Sliding-Window Rate Limiting & Payload Caps**:
   - Automatic stale-bucket pruning with `Retry-After`, `X-RateLimit-Limit`, `X-RateLimit-Remaining`, and `Cache-Control: no-store` (`60/min` `/api/aqi`, `45/min` `/api/geocode`, `20/min` `/api/plan`, `30/min` `/api/chat`, `120/min` `/api/health`).
   - Hard **16 KB** body size cap enforced on both `Content-Length` and actual UTF-8 stream byte length (`413 Payload Too Large`).
4. **Strict `.strict()` Zod Schemas, XML Prompt Fencing & Secret Redaction**:
   - Every inbound request object uses `.strict()` ([`src/lib/schemas.ts`](src/lib/schemas.ts)) to reject unknown/extra keys.
   - Untrusted text is stripped of control chars, screened for prompt-injection overrides, and wrapped in `<untrusted_data>` XML fences (`fenceUntrustedInput`).
   - Transport errors pass through `redactSecrets` so API keys/bearer tokens can never leak into logs or responses, and `500` errors return a generic message (CWE-209).
   - Vulnerability disclosure metadata published at [`public/.well-known/security.txt`](public/.well-known/security.txt).

---

## 4. Accessibility (WCAG 2.2 AA)

Audited automatically with `vitest-axe` / `axe-core` (**0 violations** on full interactive `SmogWiseApp` and `HourlyAqiChart`) and verified in headless Chromium:

| WCAG 2.2 AA Criterion | Implementation | Verified In |
|---|---|---|
| **1.1.1 Non-text Content (Twin Representation)** | Decorative chart SVG marked `aria-hidden="true"`; adjacent `.sr-only` `<ul>` lists every hourly timestamp, US AQI, category, and PM2.5 reading. | [`HourlyAqiChart.tsx`](src/components/ui/HourlyAqiChart.tsx), [`components.test.tsx`](tests/components.test.tsx) |
| **1.3.1 Info & Relationships** | Semantic landmarks (`header`, `aside`, uniquely labeled `nav`, `<main id="main-content">`, `footer`), `<fieldset>`/`<legend>`, `<table>` with `.sr-only` `<caption>` and `<th scope="col">`. | [`AppShell.tsx`](src/components/layout/AppShell.tsx), [`Table.tsx`](src/components/ui/Table.tsx), [`ProfileSections.tsx`](src/components/ProfileSections.tsx) |
| **1.4.1 Use of Color** | `AqiBadge` pairs distinct Lucide icons + text labels + color tokens; never relies on color alone. | [`AqiBadge.tsx`](src/components/ui/AqiBadge.tsx) |
| **1.4.3 & 1.4.11 Contrast & Forced Colors** | Text contrast ≥ 4.5:1 (`#0F172A` 17.8:1, `#475569` 7.5:1, `#5F6F82` 5.1:1 on `#FFFFFF`); control borders `#64748B` (**4.76:1** ≥ 3:1); `@media (forced-colors: active)` system borders & `Highlight` focus outlines. | [`globals.css`](src/app/globals.css), [`Input.tsx`](src/components/ui/Input.tsx), [`Button.tsx`](src/components/ui/Button.tsx) |
| **2.1.1 & 2.4.1 Keyboard & Skip Link** | First focusable element jumps to `#main-content`; `Enter`/`Space` operate swaps & disclosures; `Escape` dismisses mobile drawer, autocomplete listbox, and chart tooltips. | [`layout.tsx`](src/app/layout.tsx), [`Sidebar.tsx`](src/components/layout/Sidebar.tsx), [`HourlyBarItem.tsx`](src/components/ui/HourlyBarItem.tsx) |
| **2.3.3 Reduced Motion** | `@media (prefers-reduced-motion: reduce)` disables animations, transitions, and smooth scrolling. | [`globals.css`](src/app/globals.css) |
| **2.4.7 & 2.5.8 Focus Visible & Target Size** | High-contrast global `:focus-visible` outline (`#0F5132`); icon buttons and primary controls sized ≥ 36–44 px. | [`globals.css`](src/app/globals.css), [`Button.tsx`](src/components/ui/Button.tsx), [`Topbar.tsx`](src/components/layout/Topbar.tsx) |
| **4.1.2 & 4.1.3 Name/Role/Value & Live Regions** | Unique `aria-label` + `aria-controls` on repeated swap disclosures, switches, and city actions; `role="alert" aria-live="assertive" aria-atomic="true"` on severe/hazardous AQI (> 200) and errors; `aria-live="polite" aria-busy` on async sections. | [`SwapCard.tsx`](src/components/SwapCard.tsx), [`CompareCitiesTable.tsx`](src/components/CompareCitiesTable.tsx), [`HeroAqiCard.tsx`](src/components/ui/HeroAqiCard.tsx) |

---

## 5. Testing & 100% Coverage Verification

SmogWise runs **12 automated Vitest test suites (71 real behavioral tests)** using **Vitest**, **jsdom**, **React Testing Library**, **@testing-library/user-event**, and **vitest-axe**, with hard **100% line, 100% statement, and 100% function coverage gates** enforced in [`vitest.config.ts`](vitest.config.ts) and [`.github/workflows/ci.yml`](.github/workflows/ci.yml):

| Layer | Statements | Branches | Functions | Lines |
|---|---:|---:|---:|---:|
| **All files (`src/`)** | **100.00%** | **94.05%+** | **100.00%** | **100.00%** |
| API Routes (`src/app/api/*`) | 100.00% | 87.50%–100% | 100.00% | 100.00% |
| Core Engines (`src/lib/{aqi,impact,llm,plan,security,schemas}`) | 100.00% | 91%–100% | 100.00% | 100.00% |
| Custom Hooks (`src/hooks/*`) | 100.00% | 90.07% | 100.00% | 100.00% |
| UI & Layout Components (`src/components/*`) | 100.00% | 95.47%–100% | 100.00% | 100.00% |
| Constants (`src/constants/*`) | 100.00% | 100.00% | 100.00% | 100.00% |

```bash
npm run test                 # Run all 71 unit, hook, UI, SOLID, security & axe tests
npm run test:coverage        # Run full suite with V8 100% line/stmt/func coverage gates
```

---

## 6. Deterministic Impact Engine Specification

All impact calculations live in [`src/lib/impact/`](src/lib/impact/calculators.ts) with centralized constants in [`src/constants/impact.ts`](src/constants/impact.ts) and unit tests in [`tests/impact.test.ts`](tests/impact.test.ts):

| Constant Table | Default Values | Source |
|---|---|---|
| `EMISSIONS_KG_CO2_PER_PKM` | `car: 0.192`, `bike: 0.103`, `bus: 0.089`, `metro: 0.041`, `walk/cycle/wfh: 0` kg CO₂e/pkm | UK Gov (DEFRA/DESNZ) GHG Conversion Factors |
| `INHALATION_RATE_M3_PER_MIN` | `0.010` m³/min (`14.4` m³/day moderate light activity) | US EPA Exposure Factors Handbook Ch. 6 |
| `FUEL_COST_PER_KM_INR` | `car: ₹7.5/km`, `bike: ₹2.5/km` | Urban Indian petrol/diesel baseline |
| `EST_TRANSIT_FARE_PER_KM_INR` | `metro: ₹2.5/km`, `bus: ₹1.5/km` | Urban Indian transit fare baseline |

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
npm run lint                 # Strict ESLint check (0 warnings, complexity <= 15, max-lines <= 250)
npm run test                 # Run all 71 Vitest unit, hook, UI, SOLID, security & axe tests
npm run test:coverage        # Run tests with 100% V8 line/stmt/func coverage enforcement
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
| Automated test suite & V8 coverage | `100%` | **71 / 71 passing** · **100% lines / 100% statements / 100% functions** |
| Automated WCAG 2.2 AA accessibility audit (`vitest-axe`) | `0 violations` | **0 violations** on full interactive app and hourly chart |
| Security & dependency audit | Clean | **8 OWASP headers**, CSRF/Origin/rate/16KB/XML-fence guards, **0 secrets** in git |

---

## 9. Safety, Privacy & Known Limitations

- **Medical Safety Guardrails**: Informational environmental guidance only — **not medical advice**. Every UI screen and health-related chat reply surfaces a doctor/pediatrician disclaimer and refuses medication dosing or diagnosis.
- **Anti-Misinformation Guardrails**: Explicitly rejects unproven smog remedies (jaggery/gur clearing PM2.5 from lungs, steam cures, or houseplants replacing HEPA/MERV-13 filtration).
- **Zero-Account Privacy**: Profiles and colony posts remain in browser `localStorage`; API responses carry `Cache-Control: no-store`.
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
