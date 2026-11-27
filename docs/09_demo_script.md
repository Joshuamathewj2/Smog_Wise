# 09 — Demo-First Script (Phase 8) — 2 min 40 s (write BEFORE building; build only what this needs)

**Hook (0:00–0:20)**
"Last January, Delhi's AQI hit 450 and schools closed for a week. Millions of parents stared at an AQI app asking one question: okay… but what do we actually DO today? AQI apps show a number. SmogWise shows a plan — personalized to your family, your commute, your home — and tells you exactly what each choice is worth."

**Problem (0:20–0:40)** — one verified stat (WHO Fact Sheet: ambient air pollution linked to ~4.2M premature deaths/year, 89% in LMICs; 2021 PM2.5 guideline 5 µg/m³) + "families make 20+ smog decisions a day with zero guidance."

**Live demo (0:40–1:50)**
1. Type **Delhi** → AQI card appears with live PM2.5, source, timestamp: "AQI 310, rising."
2. Quick profile: "2 adults, 1 kid (6), car commute 12 km, apartment, no purifier, medium budget."
3. **"Build my day"** → three sections render in seconds:
   - Routine: "Outdoor play only 12:00–14:00; mask on after 17:00; purifier DIY box-fan hack tonight."
   - Indoor hacks: "Wet-dust at noon; seal the west-facing window; 2 cross-ventilation minutes at 2 pm when AQI dips."
   - Swaps: "Car → metro", "Gas stove → one-pot meals", "Delivery → batch errands Wednesday."
4. **Wow moment (1:30–1:50)**: tap "swap car → metro" → impact card flips: **"−1.9 kg CO₂, −22 min at AQI 310, saves ₹180/day"** — with a "how we calculate" tooltip showing the emission factor.
5. Ask the chat: **"Safe for my 6-year-old outside at 4 pm?"** → "AQI forecast at 16:00 is ~330 and rising — keep play indoors until ~2 pm; brief masked walk is acceptable; consult your pediatrician for persistent symptoms."

**Impact & differentiation (1:50–2:20)** — real measured numbers from docs/11 (latency, data freshness); differentiation: "AQI apps inform. SmogWise acts — and proves it."

**Vision + CTA (2:20–2:40)** — community mode (colony carpool walls, school boards), more languages; "Smog is seasonal. Decisions are daily. SmogWise makes the healthy choice the easy choice."

**Backup**: recorded video of this exact script in `/demo/smogwise-demo.mp4` (live screenshots captured from production Next.js app + voiceover narration + verified metrics from `docs/11_evaluation.md`).
