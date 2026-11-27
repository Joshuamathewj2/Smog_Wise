# 10 — Progress Log (COMPLETE — Phases 0–12)

## Current state
- [x] Phase 0–8 planning complete (docs/01–09 written)
- [x] M1 walking skeleton (Tasks #1–#4)
- [x] M2 MVP core (Tasks #5–#9)
- [x] M3 polish (Tasks #10–#12)
- [x] Phase 10 evaluation & skeptical-judge top-3 fixes (Task #13)
- [x] Phase 11 packaging: README, demo video, submission docs (Task #14)
- [x] Phase 12 final QA gate: fresh-clone + checklist (Task #15 — 9/9 PASS)

## Log
### 2026-11-27 21:16 — Tasks #1–#4 (M1 Walking Skeleton)
Done: Verified docs/01–09 vs inputs/; logged Assumptions #7–#10 & Decisions #7–#9; initialized git repo, Next.js 14 + TS + Tailwind + MIT LICENSE + .gitignore + .env.example; implemented `/api/geocode`, `/api/aqi` (Open-Meteo + WAQI backup + labeled mock fallback), `/api/health`, `CitySearch`, and `AqiCard`. | Blocked: None | Next: M2 MVP core.

### 2026-11-27 22:38 — Tasks #5–#9 (M2 MVP Core)
Done: Built 60-sec `ProfileForm` (localStorage + Demo Family preset); deterministic `src/lib/impact.ts` (exact docs/06 UK DEFRA + US EPA constants); Vercel AI SDK multi-provider `/api/plan` with strict Zod validation + 1 auto-repair retry + server-side impact hydration; 3-section `PlanView` + live `ImpactSummaryCard`; Vitest suite. | Blocked: Rollup Windows optional binary resolved cleanly via `optionalDependencies`. | Next: M3 polish.

### 2026-11-27 22:44 — Tasks #10–#12 (M3 Polish)
Done: Built grounded `/api/chat` + `PlanChat` with safety & anti-folk-remedy guardrails, starter chips, and citations; expandable "How we calculate" formula drawers; loading/error/labeled fallback states; WCAG focus/contrast polish; neighborhood `CommunityBoard` + WhatsApp share summary. | Blocked: None | Next: Phase 10 live evaluation.

### 2026-11-27 23:28 — Task #13 (Phase 10 Evaluation & Skeptical-Judge Hardening)
Done: Fixed top 3 weaknesses — compact 1-shot 4-field JSON + deterministic hydration (**6.13 s** median latency, **20/20** live LLM JSON validity, **0** fallbacks/retries), instantaneous hourly PM2.5 window selection (`14:00–16:00` at 65.1 µg/m³), evidence-anchored chat guardrails (**8/10** strict manual / **10/10** automated groundedness), and `src/app/icon.svg` (**0** console errors). Filled `docs/11_evaluation.md`; verified 22/22 tests, 0 secrets, 418/418 GPL-free packages. | Blocked: None | Next: Phase 11 packaging.

### 2026-11-27 23:36 — Task #14 (Phase 11 Packaging)
Done: Captured 5 live Chromium Playwright screenshots (`demo/frames/`), rendered narrated H.264 backup demo (`/demo/smogwise-demo.mp4`, `179.6 s`, `3.19 MB`) matching `docs/09_demo_script.md`, and finalized `README.md`, `submission/PROJECT_DESCRIPTION.md` (135 & 527 words), `submission/PITCH_DECK_OUTLINE.md`, `submission/QA_PREP.md`, and `submission/IMPACT_AND_ETHICS.md`. | Blocked: None | Next: Phase 12 QA gate.

### 2026-11-27 23:39 — Task #15 (Phase 12 Final QA Gate)
Done: Verified fresh-clone reproducibility in `%TEMP%\smogwise-fresh-clone-qa` (`npm ci` exit 0, `npm run test` 22/22 pass, `npm run build` 10/10 routes pass), confirmed `git log -p` secret scan clean (0 matches) and live `/api/health` OK, and marked all 9/9 items PASS in `docs/12_submission_checklist.md`. | Blocked: None | Next: Deliver final report.
