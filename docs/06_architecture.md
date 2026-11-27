# 06 — Architecture & Design (Phase 5)

## Tech stack (boring + reliable, one standout piece)
| Layer | Choice | Why |
|---|---|---|
| Frontend | Next.js 14 (App Router, TypeScript, TailwindCSS) | One deployable, fast to build, Vercel-native |
| GenAI | Vercel AI SDK + OpenAI gpt-4o-mini (or Gemini 1.5 Flash free tier) | Structured JSON output, low latency, cheap |
| Air quality | Open-Meteo Air Quality API (no key) + Geocoding API | Zero-key removes demo-day failure mode |
| Impact engine | Pure TypeScript module `impact.ts` (deterministic, unit-tested) | Numbers reproducible & defensible |
| Deploy | Vercel (frontend + API routes as serverless) | Live link in minutes, free tier |
| State | React state + localStorage (no accounts, privacy-first) | Family-friendly, zero auth risk |

**Standout component**: the deterministic Impact Engine — an LLM proposes, the engine disposes. Judges see exact math.

## User flow
```
Landing → "Where do you live?" (search / geolocate)
   → Live AQI card (source + timestamp)
   → 60-sec lifestyle profile (5 quick questions)
   → "Build my day" → GenAI plan (3 sections)
   → Each swap shows Impact card [PM2.5 | CO2 | money]
   → "Ask a follow-up" chat (grounded)
   → Share card (community stretch)
```

## Architecture diagram
```mermaid
flowchart LR
  U[Family user
Browser] --> FE[Next.js frontend
Tailwind UI]
  FE -->|POST /api/aqi?lat&lon| AQ[Open-Meteo AQ API]
  FE -->|city name| GEO[Open-Meteo Geocoding]
  FE -->|POST /api/plan {profile, aqi}| LLM[LLM via Vercel AI SDK
JSON mode]
  LLM -->|validated JSON| VAL[Zod schema validation]
  VAL --> FE
  FE -->|swap choices| IE[Impact Engine
impact.ts]
  IE -->|quantified deltas| FE
  FE -->|POST /api/chat| LLM
```

## Data model (TypeScript types)
```ts
type LifestyleProfile = {
  city: string; lat: number; lon: number;
  household: { adults: number; kids: number; elderly: boolean; respiratory: boolean };
  commute: { mode: 'car'|'bike'|'bus'|'metro'|'walk'|'wfh'; oneWayKm: number };
  home: { type: 'apartment'|'house'; windows: 'sealed'|'drafty'; purifier: boolean };
  budget: 'low'|'medium'|'high';
};
type PlanSection = { title: string; items: PlanItem[] };
type PlanItem = {
  id: string; action: string; why: string;          // from LLM, grounded in AQI+profile
  swaps?: SwapOption[];
};
type SwapOption = {
  label: string; from: string; to: string;
  impact: { pm25AvoidedUg: number; co2SavedKg: number; moneySaved: number; method: string };
};
```

## API contracts
```
GET  /api/aqi?lat&lon            -> { aqiUS: number, pm25: number, pm10: number, no2: number,
                                      timestamp: ISO8601, source: 'open-meteo', trend: 'rising'|'falling'|'steady' }
POST /api/plan                   -> { profile, aqi } => Plan { sections: PlanSection[], disclaimer: string }
                                   (server-side: fetch AQI if missing, prompt LLM, Zod-validate, retry once on invalid)
POST /api/chat                   -> { profile, aqi, history, question } => { answer: string, citations: string[] }
GET  /api/geocode?q=delhi        -> [{ name, country, lat, lon }]
```

## Impact Engine constants (document, cite, unit-test)
```
EMISSIONS_KG_CO2_PER_PKM = { car: 0.192, bike: 0.084, bus: 0.105, metro: 0.041, walk: 0, cycle: 0 }
EXPOSURE_UG_PM25_PER_MIN_OUTDOOR = pm25_ugm3 * 0.010  // resting inhalation ~0.01 m3/min; doc + sensitivity note
FUEL_COST_PER_KM_INR  = { car: 7.5, bike: 2.5 }        // editable, shown in UI
```
Every impact card displays a "How we calculate this" tooltip naming the constant + source. LLM never invents numbers — it only proposes swaps; the engine computes.

## Security / privacy / ethics
- No accounts, no PII storage; profile lives in browser localStorage.
- API keys only in server env; `.env.example` documents them; `.gitignore` covers `.env`.
- Guardrails: chat refuses medical diagnosis ("consult a doctor"), never recommends unverified remedies (no "eat jaggery to beat smog"), cites AQI timestamp.
- Accessibility: WCAG AA contrast, readable at 200% zoom, plain language.
- Scalability story: stateless serverless functions scale horizontally; impact engine is pure CPU; LLM costs bounded by JSON schema size.
