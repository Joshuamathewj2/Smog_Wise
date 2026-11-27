# PROGRESS.md — read this FIRST after any restart

**Current phase**: 10 (Evaluation & Skeptical-Judge Hardening) — Phase 9 (M1–M3 implementation) is COMPLETE and building cleanly.
**Last completed**: Phase 9 (Tasks #1–#12: Next.js 14 MVP + live Open-Meteo AQ + deterministic Impact Engine + Zod-validated `/api/plan` + grounded `/api/chat` + Community Board + 20/20 Vitest tests + clean `next build`).
**Next action**: Task #13 in docs/08_plan.md — run live end-to-end browser verification + Phase 10 evaluation suite (`scripts/evaluate.mjs`: 10 latency runs, AQI freshness, 20 live plan JSON generations, 10 chat transcripts), fill `docs/11_evaluation.md`, perform skeptical-judge review, and fix top 3 weaknesses.
**MVP flow verified**: city → AQI → profile → plan (3 sections) → swap → impact card → chat follow-up (testing live now).
**Never break the runnable version. Commit after every milestone.**
