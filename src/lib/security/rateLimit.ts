/**
 * Per-IP sliding-window API rate limiter with periodic stale-entry cleanup.
 */

export interface RateLimitConfig {
  /** Logical route bucket name, e.g. "api:plan". */
  keyPrefix: string;
  /** Maximum allowed requests per IP inside `windowMs`. */
  maxRequests: number;
  /** Sliding window length in milliseconds. */
  windowMs: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
}

const MAX_IP_LENGTH = 64;
const CLEANUP_INTERVAL_MS = 60_000;

const bucketStore = new Map<string, number[]>();
let lastCleanupAt = Date.now();

/**
 * Extracts a normalized client IP address from forwarded headers with a safe fallback.
 */
export function extractClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first.slice(0, MAX_IP_LENGTH);
  }
  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp) return realIp.slice(0, MAX_IP_LENGTH);
  return "local-client";
}

function pruneStaleBuckets(now: number, maxWindowMs: number): void {
  if (now - lastCleanupAt < CLEANUP_INTERVAL_MS) return;
  lastCleanupAt = now;
  const cutoff = now - maxWindowMs;
  bucketStore.forEach((timestamps, key) => {
    const fresh = timestamps.filter((ts: number) => ts > cutoff);
    if (fresh.length === 0) {
      bucketStore.delete(key);
    } else {
      bucketStore.set(key, fresh);
    }
  });
}

/**
 * Evaluates whether a request from `clientIp` is permitted within its sliding window.
 */
export function checkRateLimit(
  clientIp: string,
  config: RateLimitConfig,
  now: number = Date.now()
): RateLimitResult {
  pruneStaleBuckets(now, Math.max(config.windowMs, CLEANUP_INTERVAL_MS));

  const bucketKey = `${config.keyPrefix}:${clientIp}`;
  const cutoff = now - config.windowMs;
  const existing = bucketStore.get(bucketKey) ?? [];
  const active = existing.filter((ts) => ts > cutoff);

  if (active.length >= config.maxRequests) {
    const oldest = active[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + config.windowMs - now) / 1000));
    bucketStore.set(bucketKey, active);
    return { allowed: false, remaining: 0, retryAfterSec };
  }

  active.push(now);
  bucketStore.set(bucketKey, active);
  return {
    allowed: true,
    remaining: Math.max(0, config.maxRequests - active.length),
    retryAfterSec: 0,
  };
}

/**
 * Clears in-memory rate-limit counters (intended for deterministic automated tests).
 */
export function resetRateLimitStore(): void {
  bucketStore.clear();
  lastCleanupAt = Date.now();
}
