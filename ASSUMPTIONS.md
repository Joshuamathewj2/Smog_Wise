# ASSUMPTIONS.md

| # | Assumption | Reason / what would change it |
|---|---|---|
| 1 | 48 h solo build window | Default; adjust docs/08 if official rules differ |
| 2 | Judging weights as in inputs/JUDGING_CRITERIA.md | Verify against official rubric (no separate official rubric supplied; defaults retained) |
| 3 | LLM = OpenAI gpt-4o-mini, Gemini Flash, Anthropic Haiku, or local Ollama (`llama3.2:1b`) via Vercel AI SDK | Multi-provider adapter built; in this execution environment `OPENAI_API_KEY` and `GEMINI_API_KEY` are unset and `ANTHROPIC_API_KEY` returned low credit balance, so local Ollama (`http://127.0.0.1:11434/v1`, model `llama3.2:1b`) runs live GenAI inference for dev, evals, and demo; cloud keys activate automatically when provided in `.env` |
| 4 | Open-Meteo AQ data is acceptable as "real" data | Free, no key, official global API; verified live returning real Delhi hourly/current PM2.5, PM10, NO₂, US AQI; WAQI token fallback supported |
| 5 | Emission factors from UK DEFRA/DESNZ factors approximate Indian context | Preserves exact `docs/06` constants (`car: 0.192`, `bike: 0.084`, `bus: 0.105`, `metro: 0.041`, `walk/cycle: 0` kg CO₂e/pkm) with explicit regional sensitivity note (2025/2026 UK avg car ~0.166–0.167; Indian petrol hatchback/grid mix may vary ±20–30%) |
| 6 | No accounts = privacy-first and feasible in 48 h | Family audience; avoids auth scope-creep; profile & community board notes stay in browser `localStorage` |
| 7 | Adult light-activity/daily-average inhalation rate = `0.010 m³/min` | Matches `docs/06` constant and aligns with US EPA Exposure Factors Handbook daily mean adult inhalation (~15–16 m³/day ≈ 0.0104–0.011 m³/min; resting ~0.005 m³/min, active play/cycling higher). Disclosed in tooltip |
| 8 | Net commute money savings subtract estimated transit fare from fuel cost | Uses `docs/06` fuel costs (`car: ₹7.5/km`, `bike: ₹2.5/km`) minus transparent estimated transit fare (`metro: ₹2.5/km`, `bus: ₹1.5/km`) so savings aren't overstated; gross fuel saved also shown in tooltip |
| 9 | Package manager = `npm` (Node 24.21, npm 11.19) instead of `pnpm` | `pnpm` is not installed on host; `npm install && npm run dev` satisfies `< 5` reproducible commands with committed `package-lock.json` |
| 10 | Live deployment URL vs local verification | Verified locally on `http://localhost:3000` (and checked if Vercel/hosting auth exists); if no cloud hosting auth is configured on the machine, we document exact 1-command Vercel deploy + full local verification honestly rather than fabricating a live URL |
