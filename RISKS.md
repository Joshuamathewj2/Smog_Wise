# RISKS.md — live register (update throughout; mirrors docs/07)

| Risk | L | Mitigation / Fallback (verified) | Owner-task |
|---|---|---|---|
| LLM quota/key failure on demo day | M | Multi-provider router (OpenAI/Gemini/Anthropic/local Ollama) + recorded demo video (`/demo/smogwise-demo.mp4`) + clearly labeled deterministic fallback template | docs/08 #14 |
| Invalid LLM JSON | M | Strict Zod schema (`LlmCompactPlanSchema`) + 1 auto-repair retry + numeric-hallucination scrubber + labeled fallback | #6 |
| Open-Meteo outage | L | WAQI token backup (`WAQI_TOKEN`) + clearly labeled offline snapshot (`src/data/mock-aqi.json`, `isFallback: true`) | #3 |
| Latency > 10 s | M | Compact 4-field GenAI JSON schema (~100–130 tokens) + Ollama `keep_alive` + server-side deterministic impact hydration + loading skeletons | #11 / Phase 10 |
| Lagged 24h AQI skews outdoor window | M | Fixed in Phase 10: `computeWindows()` optimizes by instantaneous hourly `pm2_5` (µg/m³) rather than 24h-rolling `us_aqi` | Phase 10 fix |
| Scope creep | H | Enforced MoSCoW in docs/05; cut auth/accounts, native apps, and multi-language bloat | PM rule |
