# 10 — Progress Log (Phase 9–10; update after every milestone/task)

## Current state
- [x] Phase 0–8 planning complete (docs/01–09 written)
- [x] M1 walking skeleton (Tasks #1–#4)
- [x] M2 MVP core (Tasks #5–#9)
- [x] M3 polish (Tasks #10–#12)
- [x] Phase 10 evaluation & skeptical-judge top-3 fixes (Task #13)
- [ ] Phase 11 packaging: README, demo video, submission docs (Task #14)
- [ ] Phase 12 final QA gate: fresh-clone + checklist (Task #15)

## Log
### 2026-11-27 21:16 — Tasks #1–#4 (M1 Walking Skeleton)
Done: Verified docs/01–09 vs inputs/; logged Assumptions #7–#10 & Decisions #7–#9; initialized git repo, Next.js 14 + TS + Tailwind + MIT LICENSE + .gitignore + .env.example; implemented `/api/geocode`, `/api/aqi` (Open-Meteo + WAQI backup + labeled mock fallback), `/api/health`, `CitySearch`, and `AqiCard`. | Blocked: None | Next: M2 MVP core.

### 2026-11-27 22:38 — Tasks #5–#9 (M2 MVP Core)
Done: Built 60-sec `ProfileForm` (localStorage + Demo Family preset); deterministic `src/lib/impact.ts` (exact docs/06 UK DEFRA + US EPA constants); Vercel AI SDK multi-provider `/api/plan` with strict Zod validation + 1 auto-repair retry + server-side impact hydration; 3-section `PlanView` + live `ImpactSummaryCard`; Vitest suite. | Blocked: Rollup Windows optional binary resolved cleanly via `optionalDependencies`. | Next: M3 polish.

### 2026-11-27 22:44 — Tasks #10–#12 (M3 Polish)
Done: Built grounded `/api/chat` + `PlanChat` with safety & anti-folk-remedy guardrails, starter chips, and citations; expandable "How we calculate" formula drawers; loading/error/labeled fallback states; WCAG focus/contrast polish; neighborhood `CommunityBoard` + WhatsApp share summary. | Blocked: None | Next: Phase 10 live evaluation.

### 2026-11-27 23:28 — Task #13 (Phase 10 Evaluation & Skeptical-Judge Hardening)
Done: Found and fixed top 3 real weaknesses via live browser & API testing — (1) switched to compact 1-shot 4-field JSON + deterministic hydration cutting local CPU latency from >25 s timeout to **6.13 s median** with **20/20 (100%) live LLM schema validity**, (2) optimized `computeWindows()` & hourly chart by instantaneous PM2.5 (`14:00–16:00` at 65.1 µg/m³ vs morning inversion 232.6 µg/m³), (3) hardened chat prompt & guardrails raising strict manual rubric score from **6/10 → 8/10** (`10/10` automated) and added `src/app/icon.svg` (**0 console errors**). Filled `docs/11_evaluation.md` with all real measured metrics; verified 22/22 Vitest tests, 0 secrets in git, and 418/418 transitive packages GPL-free. | Blocked: None | Next: Phase 11 (demo video capture + README + submission docs).
