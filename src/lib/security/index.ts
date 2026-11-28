/**
 * Barrel export for API rate limiting, CSRF admission, body limits, sanitization, and route guards.
 */

export { DEFAULT_MAX_BODY_BYTES, readBoundedJsonBody, type ReadJsonBodyResult } from "./bodyLimit";
export { verifyMutationOriginAndContentType, type CsrfCheckResult } from "./csrf";
export {
  checkRateLimit,
  extractClientIp,
  resetRateLimitStore,
  type RateLimitConfig,
  type RateLimitResult,
} from "./rateLimit";
export {
  fenceUntrustedInput,
  redactSecrets,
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
