# 10 — Progress Log (Phase 9; update after every milestone/task)

## Current state
- [x] Phase 0–8 planning complete (docs/01–09 written)
- [x] M1 walking skeleton (Tasks #1–#4)
- [x] M2 MVP core (Tasks #5–#9)
- [x] M3 polish (Tasks #10–#12)
- [ ] M4 packaging (Tasks #13–#15)

## Log
### 2026-11-27 21:16 — Tasks #1–#4 (M1 Walking Skeleton)
Done: Verified docs/01–09 vs inputs/; logged Assumptions #7–#10 & Decisions #7–#9; initialized git repo, Next.js 14 + TS + Tailwind + MIT LICENSE + .gitignore + .env.example; implemented `/api/geocode`, `/api/aqi` (Open-Meteo + WAQI backup + labeled mock fallback), `/api/health`, `CitySearch`, and `AqiCard` (source + UTC timestamp + trend + 24h curve + safest window). | Blocked: None | Next: M2 MVP core.

### 2026-11-27 22:38 — Tasks #5–#9 (M2 MVP Core)
Done: Built 60-sec `ProfileForm` with localStorage persistence + Demo Family preset; implemented deterministic `src/lib/impact.ts` (exact docs/06 UK DEFRA + US EPA constants); implemented Vercel AI SDK multi-provider `/api/plan` with strict Zod validation + 1 auto-repair retry + server-side impact hydration; built 3-section `PlanView` + live `ImpactSummaryCard` with toggleable swaps; wrote 20 Vitest unit/schema/API tests (20/20 passing). | Blocked: Rollup Windows optional binary resolved via `optionalDependencies`. | Next: M3 polish.

### 2026-11-27 22:44 — Tasks #10–#12 (M3 Polish)
Done: Built grounded `/api/chat` + `PlanChat` with safety & anti-folk-remedy guardrails, starter chips, and explicit citations; added expandable "How we calculate" method/source/sensitivity tooltips; added loading skeletons, error retry banners, labeled offline fallback plans, WCAG focus/contrast polish, and neighborhood `CommunityBoard` + WhatsApp share summary. Verified `tsc --noEmit` (0 errors), `next lint` (0 warnings), `vitest run` (20/20 pass), license check (20/20 permissive), and `next build` (pass). | Blocked: None | Next: Phase 10 real evaluation suite (`docs/11_evaluation.md`).
