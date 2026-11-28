/**
 * Per-route rate-limiting windows and request size limits for SmogWise API endpoints.
 */

import type { RateLimitConfig } from "@/types";

export const API_MAX_BODY_BYTES = 16 * 1024;

export const API_RATE_LIMITS: Record<
  "aqi" | "geocode" | "plan" | "chat" | "health",
  RateLimitConfig
> = {
  aqi: { keyPrefix: "api:aqi", maxRequests: 60, windowMs: 60_000 },
  geocode: { keyPrefix: "api:geocode", maxRequests: 45, windowMs: 60_000 },
  plan: { keyPrefix: "api:plan", maxRequests: 20, windowMs: 60_000 },
  chat: { keyPrefix: "api:chat", maxRequests: 30, windowMs: 60_000 },
  health: { keyPrefix: "api:health", maxRequests: 120, windowMs: 60_000 },
};
