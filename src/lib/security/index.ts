/**
 * Barrel export for API rate limiting, body size limits, input sanitization, and route guards.
 */

export { DEFAULT_MAX_BODY_BYTES, readBoundedJsonBody, type ReadJsonBodyResult } from "./bodyLimit";
export {
  checkRateLimit,
  extractClientIp,
  resetRateLimitStore,
  type RateLimitConfig,
  type RateLimitResult,
} from "./rateLimit";
export {
  sanitizeChatHistory,
  sanitizeProfile,
  sanitizePromptInput,
  sanitizeText,
} from "./sanitize";
export {
  AqiQuerySchema,
  GeocodeQuerySchema,
  validateWithSchema,
  type ValidationOutcome,
} from "./validate";
export {
  withApiGuards,
  type AllowedHttpMethod,
  type ApiGuardOptions,
  type GuardedRequestContext,
} from "./withApiGuards";
