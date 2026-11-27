# DECISIONS.md

| # | Decision | Alternatives rejected | Why |
|---|---|---|---|
| 1 | GenAI plan as structured JSON rendered by UI | Raw free-text answers | Testable, reliable, fast UI; no hallucinated layout |
| 2 | Impact math in deterministic engine, not LLM | LLM computes numbers | Reproducible, defensible, unit-testable |
| 3 | Open-Meteo as primary AQ source | OpenWeather/WAQI | Zero API key = zero demo-day key failure; WAQI retained as env-configured backup |
| 4 | Next.js 14 (App Router) + Tailwind + Vercel AI SDK | Flask+React, mobile app | One deployable, TypeScript end-to-end, serverless API routes |
| 5 | Chat limited to follow-ups on the plan in MVP | Open-ended assistant | Scope control; grounding quality; demo clarity; strict safety guardrails |
| 6 | Idea #1 SmogWise over #11 gamification | Ship #11 as stretch | #1 hits rubric weights harder; #11 builds on it |
| 7 | Multi-provider LLM router (OpenAI / Gemini / Anthropic / Ollama) + labeled template fallback | Hardcoded single cloud provider | Works live locally via Ollama (`llama3.2:1b`) without cloud quota failures, and upgrades seamlessly to `gpt-4o-mini` / `gemini-2.0-flash` when keys are set |
| 8 | Include lightweight Community Colony Board + Shareable Card in M3 | Skip community completely | Directly addresses `inputs/PROBLEM_STATEMENT.md` ("families AND communities") and `inputs/JUDGING_CRITERIA.md` ("colony carpool wall") with zero auth complexity |
| 9 | Deterministic swap IDs + server-side impact hydration | Let LLM fill impact numbers | LLM picks swap category/template keys (`car_to_metro`, `car_to_wfh`, `shift_outdoor_window`, etc.); server runs `impact.ts` so every number is 100% deterministic and auditable |
