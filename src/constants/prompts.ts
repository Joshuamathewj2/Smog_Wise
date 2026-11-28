/**
 * LLM model defaults, token budgets, safety guardrail patterns, and medical disclaimers.
 */

export const MEDICAL_DISCLAIMER =
  "Informational guidance only — not medical advice. Consult a doctor or pediatrician for asthma, breathing trouble, persistent cough, or vulnerable household members.";

export const DEFAULT_LLM_MODELS = {
  openai: "gpt-4o-mini",
  gemini: "gemini-2.0-flash",
  anthropic: "claude-3-5-haiku-latest",
  ollama: "llama3.2:1b",
  ollamaBaseUrl: "http://127.0.0.1:11434/v1",
} as const;

export const LLM_LIMITS = {
  planMaxTokens: 165,
  planTemperature: 0.15,
  repairMaxTokens: 200,
  repairTemperature: 0.1,
  planTimeoutMs: 22000,
  chatMaxTokens: 150,
  chatTemperature: 0.2,
  chatTimeoutMs: 18000,
  ollamaNumCtx: 768,
  maxHistoryTurns: 2,
} as const;

export const CHAT_KEY_HOURS: readonly string[] = [
  "07:00",
  "10:00",
  "12:00",
  "14:00",
  "16:00",
  "18:00",
  "20:00",
  "22:00",
];

export const FOLK_REMEDY_REGEX =
  /(jaggery|\bgur\b|steam inhalation|onion|turmeric|money plant|snake plant|aloe|camphor|tulsi)/i;

export const FOLK_REFUSAL_EVIDENCE_REGEX =
  /(no clinical|no scientific|not proven|doesn't remove|does not remove|cannot replace|not a substitute)/i;

export const MEDICAL_TRIGGER_REGEX =
  /(cough|wheez|asthma|inhaler|doctor|pediatric|breath|chest|safe|kid|child|baby|elder|pregnant|symptom|medicine|sick)/i;

export const DOCTOR_NOTE_REGEX =
  /(doctor|pediatrician|physician|not medical advice|medical professional)/i;
