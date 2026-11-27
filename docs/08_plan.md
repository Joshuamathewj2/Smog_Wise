# 08 — Execution Plan (Phase 7) — 48 h timeline

## Milestones
- **M1 (h 0–6) Walking skeleton**: repo, Next.js app, `/api/aqi` returning real Delhi AQI, city search, AQI card on screen.
- **M2 (h 6–24) MVP core**: profile form → `/api/plan` (LLM JSON) → rendered 3-section plan; Impact Engine with unit tests; swap cards.
- **M3 (h 24–36) Polish**: chat follow-up, disclaimers, tooltips, empty/loading/error states, seed demo data.
- **M4 (h 36–48) Packaging**: eval runs, README, demo video, deck outline, submission checklist gate.

## Task breakdown (order = dependency)
| # | Task | Est. | Milestone |
|---|---|---|---|
| 1 | Repo init: Next.js+TS+Tailwind, .gitignore, LICENSE(MIT), .env.example, README stub | 45m | M1 |
| 2 | Geocoding search + geolocation | 1.5h | M1 |
| 3 | `/api/aqi` server route → Open-Meteo, typed response | 1.5h | M1 |
| 4 | AQI card UI with source + timestamp + trend | 1h | M1 |
| 5 | Profile form (5 questions) + localStorage | 2h | M2 |
| 6 | LLM prompt v1 + `/api/plan` + Zod schema | 3h | M2 |
| 7 | Plan rendering (3 sections, swap cards) | 2.5h | M2 |
| 8 | Impact Engine `impact.ts` + unit tests | 3h | M2 |
| 9 | Wire swap → impact card updates | 1.5h | M2 |
| 10 | `/api/chat` follow-up + guardrails | 2.5h | M3 |
| 11 | Tooltips "how we calculate", disclaimers, a11y pass | 2h | M3 |
| 12 | Error/empty/loading states + mock fallback | 1.5h | M3 |
| 13 | Eval: 20 plan generations, latency runs, groundedness spot-check → docs/11 | 3h | M4 |
| 14 | README, demo video recording, pitch deck, descriptions | 4h | M4 |
| 15 | Final QA gate → docs/12; buffer | 3h | M4 |

Reserve final ~20% for testing/demo/docs (enforced by table above).
