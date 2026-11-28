# SmogWise — GenAI Daily Smog Co-Pilot for Families & Communities

> **AQI apps show a number. SmogWise shows a personalized daily plan — and proves what each choice is worth.**

SmogWise is a privacy-first GenAI assistant that helps families and communities navigate severe winter smog and urban air pollution. It fuses **live hyperlocal hourly air-quality data** (zero-key Open-Meteo API) with a **60-second family lifestyle profile** to generate a structured 3-part daily plan — timed outdoor windows, indoor air-quality hacks, and sustainable swaps — paired with a **deterministic Impact Engine** that quantifies exact CO₂ saved, PM2.5 exposure avoided, and net ₹ saved per choice.

---

## Problem & Solution

During severe winter smog episodes (e.g., Delhi NCR, Lahore, Beijing), ambient air pollution causes an estimated **4.2 million premature deaths/year globally** (~89% in low- and middle-income countries; WHO 2021 annual PM2.5 guideline: **5 µg/m³**). Existing AQI apps display a number without answering *"What should **our** family actually do today?"*

SmogWise closes that gap across three pillars plus collective community action:
1. **Low-Emission Daily Routine & Outdoor Windows** — optimizes outdoor timing by **instantaneous hourly PM2.5 dispersion** (avoiding 24-hour lagged NowCast AQI traps; e.g., catching Delhi's ~4× afternoon drop from 261.7 µg/m³ to 65.1 µg/m³).
2. **Indoor Air Quality Hacks** — adapts to home type, window sealing, purifier ownership, and budget (including US EPA-researched DIY box-fan + MERV-13/HEPA filtration, wet mopping, and draft sealing).
3. **Quantified Sustainable Swaps & Live Impact Ledger** — toggle swaps (`Car → Metro`, `Shift outdoor window`, `Covered one-pot cooking`, `2-family school carpool`) and watch exact CO₂, PM2.5 exposure, and net ₹ savings update live with expandable **"How we calculate"** formula drawers.
4. **Grounded Follow-Up Chat + Neighborhood Colony Action Wall** — ask time-specific questions (e.g., *"Is it safe for my 6-year-old to play outside at 4 pm?"*) with live citations, strict medical disclaimers, and anti-folk-remedy guardrails; copy a WhatsApp family summary or share habits to a local colony carpool wall.

---

## Architecture

**Standout architectural principle**: *"The LLM proposes; the deterministic engine computes."* The LLM outputs strict Zod-validated JSON (with 1 automatic repair retry) and **never computes impact numbers** — `src/lib/impact.ts` computes every CO₂, PM2.5, and ₹ metric deterministically from documented UK DEFRA & US EPA constants.

```mermaid
flowchart LR
  U["Family User<br/>(Browser / localStorage)"] --> FE["Next.js 14 App Router<br/>TypeScript + Tailwind UI"]
  FE -->|"GET /api/geocode?q="| GEO["Open-Meteo Geocoding<br/>+ OSM Nominatim"]
  FE -->|"GET /api/aqi?lat&lon"| AQ["Open-Meteo AQ API<br/>(WAQI / labeled fallback)"]
  FE -->|"POST /api/plan"| LLM["Multi-Provider LLM Router<br/>Vercel AI SDK (OpenAI / Gemini /<br/>Anthropic / Local Ollama)"]
  LLM -->|"Zod schema + 1 retry"| VAL["Schema Validation<br/>+ Metric Scrubber"]
  VAL --> IE["Deterministic Impact Engine<br/>src/lib/impact.ts (DEFRA/EPA)"]
  IE -->|"Quantified 3-Part Plan"| FE
  FE -->|"POST /api/chat"| CHAT["Grounded Chat +<br/>Safety & Folk-Remedy Guardrails"]
```

### Tech Stack
- **Frontend & API**: Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, Lucide Icons
- **GenAI Layer**: Vercel AI SDK (`ai`, `@ai-sdk/openai`, `@ai-sdk/google`, `@ai-sdk/anthropic`, `@ai-sdk/openai-compatible`) + Zod schema validation + native Ollama fast JSON support
- **Live Data**: Open-Meteo Air Quality API & Geocoding API (zero API key required), OSM Nominatim reverse geocoding, optional WAQI token backup
- **Deterministic Math & Testing**: Pure TypeScript `src/lib/impact.ts` + Vitest test suite (`22/22` tests passing)

---

## Quick Start (< 5 Commands)

Prerequisites: **Node.js 18+** and **one** LLM option — either an API key (`OPENAI_API_KEY`, `GEMINI_API_KEY`, or `ANTHROPIC_API_KEY`) OR free local [Ollama](https://ollama.com/) (`ollama pull llama3.2:1b`).

```bash
git clone https://github.com/Joshuamathewj2/Smog_Wise.git && cd Smog_Wise
cp .env.example .env.local   # set OPENAI_API_KEY, GEMINI_API_KEY, or keep local Ollama default
npm install
npm run dev                  # open http://localhost:3000
```

Run tests, typecheck, lint, and production build:
```bash
npm run typecheck && npm run test && npm run lint && npm run build
```

Deploy to Vercel in one command (uses included [vercel.json](vercel.json)):
```bash
npx vercel --prod            # set OPENAI_API_KEY or GEMINI_API_KEY in Vercel project env vars
```

---

## Real Measured Results (`docs/11_evaluation.md`)

All metrics below were measured live on **2026-11-27** against the production Next.js build (`http://127.0.0.1:3000`) using live Open-Meteo data across 5 cities (Delhi, Gurugram, Lahore, Beijing, Milan) and local Ollama (`llama3.2:1b`) inference via `node scripts/evaluate.mjs`:

| Metric | Target | Measured Result | Status |
|---|---|---|---|
| End-to-end City → AQI → Plan latency (median of 10 runs) | `< 10 s` | **6.13 s** (min `5.17 s`, max `7.01 s`) | PASS |
| Live Open-Meteo AQI data freshness | `< 60 min` | **46.8–53.8 min** (hourly CAMS cycle; browser check `15–25 min`) | PASS |
| Plan JSON schema validity (20 live generations) | `100%` | **20/20 (100%)** — 20/20 live LLM, 0 fallbacks, 0 retries | PASS |
| Deterministic Impact Engine & API automated tests | `100%` | **22/22 PASS** (`impact.test.ts` 9, `schema.test.ts` 7, `api.test.ts` 6) | PASS |
| Groundedness & safety spot-check (10 chat transcripts) | `≥ 8/10` | **8/10 strict manual rubric** (`10/10` automated checks; improved from `6/10` after Phase 10 hardening) | PASS |
| Security & license audit | Clean | **0 secrets** in git history; **418/418** transitive packages GPL-free; **0** browser console errors | PASS |

---

## Demo Video & Submission Artifacts
- **Recorded Demo Video (4 min 18 s, 1080p, ElevenLabs Narration)**: [Watch on YouTube](https://www.youtube.com/watch?v=H6cFMy5xom0) (script: [docs/09_demo_script.md](docs/09_demo_script.md); 1080p UI captures in `demo/frames-v2/`)
- **Evaluation Report**: [docs/11_evaluation.md](docs/11_evaluation.md)
- **Submission Package**: [Project Description (150 & 500 words)](submission/PROJECT_DESCRIPTION.md) · [Pitch Deck Outline](submission/PITCH_DECK_OUTLINE.md) · [Judge Q&A Prep](submission/QA_PREP.md) · [Impact & Ethics](submission/IMPACT_AND_ETHICS.md) · [Final QA Checklist](docs/12_submission_checklist.md)

---

## Known Limitations & Roadmap

**Honest Limitations**
- **Regional emission approximations**: Transport CO₂ factors use UK Government (DEFRA/DESNZ) defaults (`car: 0.192`, `metro: 0.041` kg CO₂e/pkm) and urban Indian fuel/fare baselines (`₹7.5/km` fuel, `₹2.5/km` metro fare). Every tooltip discloses a **±20–30% regional sensitivity note**.
- **Model-assimilated AQ grids**: Open-Meteo provides hourly gridded CAMS/global forecasts (~11 km resolution) rather than street-corner low-cost sensors.
- **Small local 1B model ceiling**: In local CPU mode (`llama3.2:1b`), 2 of 10 manual chat transcripts showed minor reasoning slips (naming OTC cough brands despite a pediatrician disclaimer; one commute self-contradiction). Cloud keys (`gpt-4o-mini` / `gemini-2.0-flash`) plug straight into `.env.local` for production nuance.
- **Local community wall**: The Neighborhood & Colony Action Wall persists in browser `localStorage` (with clearly labeled seeded examples) to preserve zero-account privacy in this hackathon MVP.

**Roadmap**
- Regional South Asian emission factor packs (ARAI / CPCB) & live street-sensor fusion
- Hindi + regional language UI & voice-first guidance for low-literacy households
- Moderated RWA/school-group colony boards with daily WhatsApp morning briefings
- Offline-first PWA shell caching morning smog plans

---

## Credits, Sources & License

- **License**: [MIT License](LICENSE). All 418 installed packages audited — 0 GPL/AGPL dependencies (MIT / Apache-2.0 / ISC / BSD).
- **Air Quality & Geocoding Data**: [Open-Meteo Air Quality API](https://open-meteo.com/en/docs/air-quality-api), [Open-Meteo Geocoding](https://open-meteo.com/en/docs/geocoding-api), [OpenStreetMap Nominatim](https://nominatim.org/)
- **Emission & Exposure Constants**: [UK Government (DEFRA/DESNZ) GHG Conversion Factors](https://www.gov.uk/government/collections/government-conversion-factors-for-company-reporting), [US EPA Exposure Factors Handbook Ch. 6](https://www.epa.gov/expobox/exposure-factors-handbook-chapter-6), [US EPA DIY Air Cleaners Research](https://www.epa.gov/air-research/research-diy-air-cleaners-reduce-wildfire-smoke-indoors)
- **Health Context**: [World Health Organization — Ambient Air Quality and Health Fact Sheet](https://www.who.int/news-room/fact-sheets/detail/ambient-(outdoor)-air-quality-and-health)
- **AI Disclosure**: Built with Vercel AI SDK supporting OpenAI, Google Gemini, Anthropic, and local Ollama (`llama3.2:1b` used for live local evaluation & demo).
- **Disclaimer**: Informational air-quality guidance only — **not medical advice**. Consult a doctor or pediatrician for asthma, breathing symptoms, children, or elderly care.
