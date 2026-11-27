# Judge Q&A Prep — SmogWise (15 Likely Questions & Direct Answers)

1. **How is SmogWise different from AQICN, IQAir, or Plume?**
   Existing AQI apps stop at a number and generic one-size-fits-all advice ("avoid outdoors"). SmogWise fuses **live hyperlocal hourly PM2.5 curves** × a **60-second family lifestyle profile** (kids, elderly, respiratory sensitivity, commute mode/distance, home windows, purifier ownership, budget) × **Zod-validated GenAI routine generation** × a **deterministic Impact Engine** that quantifies CO₂, PM2.5 exposure, and ₹ saved per choice.

2. **Where does your air-quality data come from? Is it live?**
   Live from the zero-key **Open-Meteo Air Quality API** (global CAMS/model hourly PM2.5, PM10, NO₂, O₃, and US AQI) plus Open-Meteo Geocoding and OSM Nominatim reverse geocoding. Every AQI card shows the exact data source, UTC measurement timestamp, freshness age, and local timezone. `WAQI_TOKEN` is supported as a backup, and if all upstream APIs fail, an explicitly labeled offline snapshot (`Labeled Fallback Air-Quality Data`) prevents silent failure.

3. **Why did you optimize outdoor windows by hourly PM2.5 instead of US AQI?**
   During live testing in Delhi, we caught a real meteorological subtlety: Open-Meteo's `us_aqi` is a 24-hour rolling EPA NowCast average, so it can look slightly lower at 07:00 (`AQI 201`) even while instantaneous PM2.5 is choking (`224–241 µg/m³`), whereas afternoon thermal mixing drops instantaneous PM2.5 nearly 4× to `64.5 µg/m³` at `14:00–16:00`. Optimizing by instantaneous hourly PM2.5 gives families scientifically accurate outdoor windows (unit-tested in `tests/impact.test.ts`).

4. **How do you calculate CO₂, PM2.5 exposure, and money saved?**
   100% deterministically in `src/lib/impact.ts` — the LLM **never computes numbers**. We use documented UK Government (DEFRA/DESNZ) emission factors (`car: 0.192`, `bike: 0.084`, `bus: 0.105`, `metro: 0.041`, `walk/cycle: 0` kg CO₂e/pkm), US EPA Exposure Factors Handbook daily-average inhalation (`0.010 m³/min`), and urban Indian fuel costs (`₹7.5/km` car, `₹2.5/km` bike) **minus estimated transit fares** (`₹2.5/km` metro, `₹1.5/km` bus) so net savings are realistic. Every swap card includes an expandable **"How we calculate"** formula drawer with sources and a ±20–30% regional sensitivity note.

5. **What if the LLM hallucinates numbers or breaks JSON?**
   Three defenses: (a) **Strict Zod validation** (`LlmCompactPlanSchema`) with **1 automatic repair retry**; (b) **Deterministic Impact Hydration** where swap numbers come exclusively from `impact.ts`, plus a server-side regex scrubber (`sanitizeNoInventedMetrics`) stripping accidental `%`/`₹`/`kg CO₂` hallucinations from prose; (c) **Explicitly labeled deterministic fallback** if every LLM fails.

6. **Is the health advice safe? What about folk remedies like jaggery or indoor plants?**
   SmogWise displays permanent **"Not medical advice"** notices on every plan, footer, and chat response, referring families to doctors/pediatricians for children, elderly, asthma, or symptoms. Both our chat prompt and deterministic post-check (`applyChatGuardrails`) explicitly refuse unproven folk remedies (jaggery/gur, steam inhalation cures, onions, houseplants as HEPA substitutes) and redirect to evidence-based controls (fitted N95/KF94 masks, HEPA/MERV-13 filtration).

7. **What are your real measured latency, freshness, and accuracy numbers?**
   Every metric is measured live and documented in `docs/11_evaluation.md` (20 live plan schema validations, 10 end-to-end city→plan latency runs, 5-city Open-Meteo freshness checks, 10 groundedness & safety chat transcripts, and 22 automated Vitest unit/schema/API tests). We never cite unmeasured claims.

8. **Which LLM did you use, and why does your architecture support multiple providers?**
   Built on the **Vercel AI SDK** with a clean multi-provider router supporting OpenAI (`gpt-4o-mini`), Google Gemini (`gemini-2.0-flash`), Anthropic (`claude-3-5-haiku-latest`), and local **Ollama** (`llama3.2:1b`). During local build, evaluation, and demo recording, live inference runs on local Ollama (zero cloud-quota risk); dropping an OpenAI or Gemini key into `.env.local` upgrades automatically in 1 line.

9. **How does SmogWise serve communities, not just individual families?**
   The problem statement explicitly asks for **families AND communities**. Beyond individual plans, families can one-click copy a formatted **WhatsApp Family Summary** or publish anonymized habits/carpools to the built-in **Neighborhood & Colony Smog Action Wall** (e.g., 3-family school carpools, RWA MERV-13 filter bulk-buys).

10. **What about low-income or no-purifier households?**
    The 60-second profile captures budget tier (`low` / `medium` / `high`) and purifier ownership. Households without a commercial purifier receive US EPA-researched **DIY box-fan + MERV-13/HEPA filter** guidance, wet-mopping instead of dry sweeping, and draft-sealing hacks — never paywalled.

11. **How do you protect family privacy?**
    Privacy-by-design: **zero accounts, zero login, zero PII storage, zero analytics trackers**. Profiles and local colony wall posts live solely in browser `localStorage`; server API routes are stateless and process coordinates/profile ephemerally.

12. **Can it scale to millions of families during a November Delhi smog spike?**
    Yes: Next.js API routes are stateless serverless functions; the Impact Engine is pure O(1) CPU math; Open-Meteo responses can be edge-cached per city grid cell (~15 min TTL), and compact structured LLM outputs keep token cost under ~250 tokens/request (< $0.0001/plan on `gpt-4o-mini` / Gemini Flash).

13. **What did you consciously cut to stay disciplined?**
    Per our MoSCoW scope (`docs/05_scope.md`), we cut user accounts/auth, wearable/hardware integrations, medical diagnosis, multi-language i18n beyond English, and native mobile apps so every core MVP flow works reliably with tests and real benchmarks.

14. **What are the honest limitations right now?**
    UK DEFRA emission factors and urban fuel/fare defaults are approximations (±20–30% regional sensitivity); Open-Meteo provides model-assimilated hourly grids rather than hyper-local street sensors; local 1B CPU inference is slower and less nuanced than `gpt-4o-mini`/`gemini-2.0-flash` in cloud deployments; the colony board is local-browser-persisted in the hackathon MVP rather than backed by a moderated multi-tenant DB.

15. **What is the 6-month roadmap?**
    (1) Regional Indian/South Asian emission factor packs (ARAI/CPCB); (2) Hindi + regional language & voice-first mode for low-literacy parents; (3) Moderated RWA/school-group community boards with morning WhatsApp digest bots; (4) Offline-first PWA caching morning plans for low-connectivity commutes.
