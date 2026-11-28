/**
 * Control-character stripping, prompt-injection neutralization, XML fencing, and secret redaction.
 */

import type { ChatHistoryEntry, LifestyleProfile } from "@/types";

const CONTROL_CHAR_REGEX = new RegExp("[\\x00-\\x08\\x0B\\x0C\\x0E-\\x1F\\x7F]", "g");

const SECRET_TOKEN_REGEX =
  /\b(?:AIza[0-9A-Za-z_-]{20,}|sk-[0-9A-Za-z_-]{16,}|sk-ant-[0-9A-Za-z_-]{16,}|Bearer\s+[0-9A-Za-z._-]{16,})\b/gi;

const PROMPT_INJECTION_PATTERNS: readonly RegExp[] = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+(instructions?|prompts?|rules?)/gi,
  /disregard\s+(all\s+)?(previous|prior|above)\s+(instructions?|prompts?|rules?)/gi,
  /forget\s+(all\s+)?(previous|prior|above)\s+(instructions?|rules?)/gi,
  /(?:^|\n)\s*(?:system|assistant|developer)\s*:/gi,
  /<\|(?:im_start|im_end|system|endoftext)\|>/gi,
  /###\s*(?:system|instruction|override)/gi,
  /reveal\s+(?:your\s+)?(?:system\s+prompt|api\s*key|secrets?)/gi,
];

/**
 * Strips non-printable control characters, collapses repeated whitespace, and enforces max length.
 */
export function sanitizeText(input: string, maxLength = 500): string {
  return input
    .replace(CONTROL_CHAR_REGEX, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength);
}

/**
 * Sanitizes untrusted user text before it enters any LLM message, neutralizing injection patterns.
 */
export function sanitizePromptInput(input: string, maxLength = 500): string {
  let clean = sanitizeText(input, maxLength);
  for (const pattern of PROMPT_INJECTION_PATTERNS) {
    clean = clean.replace(pattern, "[filtered]");
  }
  return clean.replace(/\s+/g, " ").trim().slice(0, maxLength);
}

/**
 * Wraps untrusted text inside explicit XML data delimiters with angle brackets defanged
 * so user text cannot break out of its data boundary inside LLM prompts.
 */
export function fenceUntrustedInput(field: string, value: string, maxLength = 500): string {
  const safeValue = sanitizePromptInput(value, maxLength).replace(/[<>]/g, "");
  return `<untrusted_data field="${field}">${safeValue}</untrusted_data>`;
}

/**
 * Redacts API-key or bearer-shaped tokens from error strings so credentials never leak in logs.
 */
export function redactSecrets(message: string): string {
  return message.replace(SECRET_TOKEN_REGEX, "[REDACTED_SECRET]");
}

/**
 * Returns a sanitized copy of a LifestyleProfile with all free-text fields cleaned and bounded.
 */
export function sanitizeProfile(profile: LifestyleProfile): LifestyleProfile {
  return {
    ...profile,
    city: sanitizePromptInput(profile.city, 120),
    country: profile.country ? sanitizePromptInput(profile.country, 120) : undefined,
    household: {
      ...profile.household,
      kidAges: profile.household.kidAges
        ? sanitizePromptInput(profile.household.kidAges, 60)
        : undefined,
    },
  };
}

/**
 * Returns sanitized chat history turns with control characters and injection patterns neutralized.
 */
export function sanitizeChatHistory(history: ChatHistoryEntry[]): ChatHistoryEntry[] {
  return history.map((entry) => ({
    role: entry.role,
    content: sanitizePromptInput(entry.content, 1000),
  }));
}
