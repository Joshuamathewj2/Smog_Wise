# 05 — Scope (Phase 4) — MoSCoW

## MUST have (MVP — one killer flow)
1. City input (search + "use my location") → live AQI from Open-Meteo.
2. 60-second lifestyle profile: household size, kids/elderly, commute mode+distance, home type, budget tier.
3. GenAI daily plan: 3 sections — outdoor windows/routine, indoor air hacks, sustainable swaps — as structured JSON.
4. **Impact explainer**: deterministic calculator converts each swap into PM2.5-exposure-avoided + CO₂ saved + money saved, with method tooltip.
5. Chat follow-up (one follow-up question allowed in MVP), grounded in the profile + live AQI, with safety guardrails.
6. "Not medical advice" disclaimers; data source + timestamp shown.

## SHOULD have (if time)
- Community board: shareable plan cards + local tips feed.
- Streaks/gamification (idea #11).
- Second language (Hindi) toggle.

## COULD have
- Push-style "tomorrow's plan" preview, mask/purifier guidance with caveats, PWA offline shell.

## WON'T have (this hackathon)
- Accounts/auth, hardware integrations, medical diagnosis, i18n beyond one extra language, native mobile apps.

## Measurable success metrics (must be real at submission)
| Metric | Target | How measured |
|---|---|---|
| First plan latency (city → plan rendered) | < 10 s | browser timing, report median of 10 runs |
| AQI data freshness | < 1 h old | API timestamp vs now |
| Plan JSON validity rate | 100% | schema validation over 20 generated plans |
| Impact math correctness | 100% | unit tests vs documented emission factors |
| Chat groundedness spot-check | ≥ 8/10 answers cite AQI/profile facts | manual rubric on 10 transcripts |
| Uptime during demo | 100% | deployed URL health check |
