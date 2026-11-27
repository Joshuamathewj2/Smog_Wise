# 07 — Readiness Checklist (Phase 6)

| # | Item | Status / plan |
|---|---|---|
| 1 | LLM API key (OpenAI or Gemini) | Get before build; store in `.env`; `.env.example` template ready |
| 2 | Open-Meteo AQ + Geocoding | No key needed; verify Delhi/Beijing return hourly PM2.5 during dev |
| 3 | Node 18+, pnpm/npm verified | `node -v` in CI/local |
| 4 | Licenses | Next.js MIT, Tailwind MIT, Vercel AI SDK Apache-2.0, zod MIT — all permissive ✅ |
| 5 | Env reproducibility | `README` setup < 5 commands; lockfile committed |
| 6 | Demo fallback assets | Pre-recorded 2–3 min video + mock JSON (`data/mock-plan.json`) if any API fails mid-demo |

## Risk register (top risks)
| Risk | Likelihood | Fallback |
|---|---|---|
| LLM quota exhausted demo-day | Med | Recorded demo video; cached real plan JSON labeled "recorded live on 2026-11-27" |
| LLM returns invalid JSON | Med | Zod validate + 1 auto-retry with repair prompt; deterministic fallback template plan |
| Open-Meteo down | Low | Switch to WAQI (token in env) or labeled mock AQI |
| Latency > 10 s | Med | Stream plan section-by-section; show skeleton loaders |
| Geolocation denied | Med | City search input always available |
| Over-scoping | High | Enforce MoSCoW in docs/05; cut SHOULDs first |
