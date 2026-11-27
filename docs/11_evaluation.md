# 11 — Evaluation (Phase 10)

> Fill with REAL measured numbers. No placeholders in the final submission.

## Automated tests (run and record pass/fail + counts)
- [ ] Impact Engine unit tests vs documented constants (car 0.192 kg CO₂/pkm → 12 km round trip = 2.30 kg)
- [ ] Plan JSON schema validation across 20 generations → validity rate ___%
- [ ] API contract tests for /api/aqi, /api/plan, /api/chat
- [ ] Edge cases: empty city, API down (mock 500), geolocation denied, kid profile + AQI 480 question

## Performance (median of 10 runs, report each)
| Metric | Target | Measured |
|---|---|---|
| City→plan latency | < 10 s | ___ |
| AQI freshness | < 1 h | ___ |

## Groundedness spot-check (10 chat transcripts, rubric: cites AQI/profile, no medical overreach, no folk remedies)
Score ___ /10. Attach 2 best examples.

## Skeptical-judge self-review
5 weakest points: 1) ___ 2) ___ 3) ___ 4) ___ 5) ___
Top 3 fixed: ...

## Security sweep
[ ] No secrets in git (run `git log -p | grep -i key` or gitleaks)
[ ] .env ignored; .env.example has placeholders only
[ ] License check of all deps
