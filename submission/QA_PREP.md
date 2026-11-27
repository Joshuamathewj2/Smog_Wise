# Judge Q&A Prep (15 likely questions)
1. How is this different from AQICN/Plume? → Action plan + personalization + quantified impact (docs/03 gap).
2. Where does AQI data come from? → Open-Meteo AQ API, timestamp shown; WAQI fallback.
3. How do you calculate impact? → Deterministic engine, documented constants (DEFRA factors), tooltips; LLM never computes numbers.
4. What if the LLM hallucinates? → JSON schema + Zod validation + retry; chat grounded in profile+AQI; guardrails.
5. Is the health advice safe? → Not medical advice disclaimers; no folk remedies; pediatrician referral language.
6. Accuracy numbers? → Real measurements from docs/11 only; never cite unmeasured claims.
7. Can it scale? → Stateless serverless; community mode roadmap.
8. What about low-literacy users? → Voice/multilingual on roadmap; plain-language UI now.
9. Monetization? → B2B2C via schools/RWAs; freemium purifier guidance (post-hackathon).
10. Offline? → PWA shell on roadmap; cached plan works.
11. Why will families trust it? → Source timestamps, method transparency, no accounts.
12. Biggest technical risk? → LLM quota; mitigations in docs/07.
13. What did you cut? → MoSCoW cut list in docs/05.
14. Data privacy? → localStorage only, no PII, no tracking.
15. What's the 6-month vision? → Community smog boards, Hindi + 2 languages, school partnerships.
