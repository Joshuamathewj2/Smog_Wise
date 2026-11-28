/**
 * Narrow, single-purpose Interface Segregation Principle (ISP) ports for SmogWise boundaries.
 */

import type { AqiData, CityResult, FetchAirQualityOptions } from "./aqi";
import type { ImpactMetrics, SwapMetadata } from "./impact";
import type { LlmTextRequest } from "./llm";
import type { LifestyleProfile } from "./plan";

/**
 * Narrow clock port so time-sensitive caches and rate limiters can be tested deterministically.
 */
export interface ClockPort {
  now(): number;
}

/**
 * Per-route sliding-window rate-limit configuration (Layer 0 contract).
 */
export interface RateLimitConfig {
  /** Logical route bucket name, e.g. "api:plan". */
  keyPrefix: string;
  /** Maximum allowed requests per IP inside `windowMs`. */
  maxRequests: number;
  /** Sliding window length in milliseconds. */
  windowMs: number;
}

/**
 * Rate-limit admission decision returned by any sliding-window rate limiter.
 */
export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
}

/**
 * Narrow air-quality reader port implemented by Open-Meteo, WAQI, and offline fallback adapters.
 */
export interface AirQualityReader {
  readonly name: string;
  fetchAqi(
    lat: number,
    lon: number,
    city?: string,
    options?: FetchAirQualityOptions
  ): Promise<AqiData>;
}

/**
 * Narrow geocoding port separating forward city search and reverse coordinate lookup from AQI feeds.
 */
export interface CityGeocoder {
  readonly name: string;
  searchCities(query: string): Promise<CityResult[]>;
  reverseGeocode(lat: number, lon: number): Promise<CityResult>;
}

/**
 * Narrow LLM text-generation port implemented by Vercel AI SDK, Ollama, and deterministic test fakes.
 */
export interface LlmTextGenerator {
  readonly provider: string;
  readonly modelName: string;
  generateText(request: LlmTextRequest): Promise<string>;
}

/**
 * Open/Closed SwapStrategy contract allowing new habit swaps to be registered without modifying dispatchers.
 */
export interface SwapStrategy {
  readonly kind: string;
  computeImpact(profile: LifestyleProfile, aqi: AqiData): ImpactMetrics;
  getMetadata(profile: LifestyleProfile, aqi: AqiData): SwapMetadata;
}
