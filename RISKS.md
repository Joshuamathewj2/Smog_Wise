# RISKS.md — live register (update throughout; mirrors docs/07)

| Risk | L | Fallback | Owner-task |
|---|---|---|---|
| LLM quota/key failure on demo day | M | Recorded video + cached real plan JSON, labeled with date | docs/08 #14 |
| Invalid LLM JSON | M | Zod + 1 repair retry; deterministic template plan | #6 |
| Open-Meteo outage | L | WAQI key env var; labeled mock AQI | #3 |
| Latency > 10 s | M | Section streaming + skeletons | #11 |
| Scope creep | H | Enforce MoSCoW; cut SHOULDs first | PM rule |
