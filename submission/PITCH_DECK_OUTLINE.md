# SmogWise — Pitch Deck Outline (10 Slides)

1. **Title & Hook — "AQI Apps Show a Number. SmogWise Shows a Plan."**
   - Severe winter smog closes schools across Delhi NCR and South Asia while parents stare at AQI 300+ wondering: *"Okay — what should our family actually do today?"*
   - Subtitle: GenAI Daily Smog Co-Pilot for Families & Communities, backed by a Deterministic Impact Engine.

2. **The Problem — Urgent, Seasonal, Unactionable**
   - **WHO Fact Sheet (verified)**: Ambient air pollution causes ~**4.2 million premature deaths/year** globally (~89% in LMICs); 2021 annual PM2.5 guideline is **5 µg/m³** (live Delhi winter PM2.5 exceeds 50× that level).
   - Families make 20+ daily smog decisions (school runs, outdoor play, windows, cooking, masks) with zero personalized guidance or impact clarity.

3. **Competitor Gap — Numbers Without Personalized Action**
   - AQICN / WAQI / SAFAR: monitoring numbers only, no lifestyle routines, no emissions math.
   - IQAir / Plume: generic health tips, not tailored per family or budget.
   - Generic ChatGPT: no live hyperlocal hourly curve, hallucinated numbers, no deterministic verification.
   - **SmogWise wedge**: Live Hourly PM2.5 × 60-sec Family Profile × Zod-Validated GenAI × Deterministic Impact Engine.

4. **Product Walkthrough (Live Screenshots: `demo/frames/`)**
   - Step 1 (`01_city_aqi.png`): Enter **Delhi** (or geolocate) → Live Open-Meteo US AQI 229, PM2.5 254.3 µg/m³, 24-hour PM2.5 dispersion curve highlighting **14:00–16:00 safest window (65.1 µg/m³)**, exact source + UTC timestamp.
   - Step 2 (`02_profile.png`): 60-sec zero-account profile (2 adults, 1 child age 6, 12 km car, drafty apartment, no purifier, medium budget).
   - Step 3 (`03_plan_sections.png`): Structured 3-part plan rendered in **6.13 s median**.

5. **The Wow Moment — Live Deterministic Impact Ledger (`04_impact_swap_active.png`)**
   - Toggle **"Swap 12 km car commute → Metro"** → Impact Ledger flips live:
     - **−3.62 kg CO₂/day** (≈ −79.6 kg over 22 smog workdays)
     - **−55.9 µg PM2.5 avoided** (−22 min road-corridor exposure)
     - **₹120 net saved/day** (₹180 gross fuel − ₹60 est. metro fare)
   - Expand **"How we calculate"** → exact UK DEFRA & US EPA formulas + ±20–30% regional sensitivity note.

6. **Architecture — "The LLM Proposes; The Engine Computes"**
   - Next.js 14 + TypeScript + Tailwind + Vercel AI SDK (OpenAI / Gemini / Anthropic / Local Ollama) + zero-key Open-Meteo APIs.
   - Strict Zod schema validation (`LlmCompactPlanSchema`) + 1 auto-repair retry + prose metric scrubber (`sanitizeNoInventedMetrics`).
   - Deterministic `src/lib/impact.ts` owns 100% of CO₂, PM2.5, and ₹ math — zero hallucinated numbers.

7. **Grounded Follow-Up Chat & Colony Action Wall (`05_chat_and_community.png`)**
   - Live Q&A (*"Safe for my 6-year-old at 4 pm?"*) cites hourly forecast, enforces permanent *"not medical advice"* pediatrician referrals, and explicitly refuses unproven folk remedies (jaggery, houseplants as purifiers).
   - Built-in **WhatsApp Family Brief** copy + **Neighborhood & Colony Smog Action Wall** (school carpools, RWA MERV-13 filter bulk-buys).

8. **Real Measured Evidence (`docs/11_evaluation.md`)**
   - **6.13 s** median end-to-end latency (10 live runs, min 5.17 s, max 7.01 s; target `< 10 s`).
   - **20/20 (100%)** live LLM plan JSON schema validity (`0` fallbacks, `0` retries across 5 global cities).
   - **< 1 hr** live Open-Meteo freshness across Delhi, Gurugram, Lahore, Beijing, Milan.
   - **8/10 strict manual / 10/10 automated** chat groundedness; **22/22** Vitest tests passing; **0** console errors; **0** secrets in git; **418/418** packages GPL-free.

9. **Privacy, Safety & Ethics (`submission/IMPACT_AND_ETHICS.md`)**
   - Privacy-first: zero accounts, zero PII, `localStorage` only, ephemeral server processing.
   - Inclusive: low-budget DIY MERV-13 box-fan hacks for families without commercial purifiers.
   - Honest limits: clearly labeled offline fallbacks, disclosed ±20–30% emission-factor sensitivity, medical guardrails.

10. **Vision & Roadmap — "Smog is Seasonal. Decisions are Daily."**
    - Next 6 months: Indian/South Asian ARAI/CPCB emission-factor packs, Hindi & regional languages + voice mode, moderated RWA/school WhatsApp briefings, offline PWA shell.
    - Backup demo video: `demo/smogwise-demo.mp4` | Quick start in `< 5` commands (`README.md`).
