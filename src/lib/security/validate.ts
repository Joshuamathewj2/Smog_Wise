/**
 * Zod query and payload validation helpers with generic, non-leaking error formatting.
 */

import { z } from "zod";
import { sanitizeText } from "./sanitize";

const finiteCoord = (min: number, max: number, label: string) =>
  z
    .string()
    .trim()
    .min(1, `${label} is required`)
    .transform((v) => Number(v))
    .refine((n) => Number.isFinite(n) && n >= min && n <= max, {
      message: `${label} must be between ${min} and ${max}`,
    });

/**
 * Strict query schema for GET /api/aqi.
 */
export const AqiQuerySchema = z.object({
  lat: finiteCoord(-90, 90, "lat"),
  lon: finiteCoord(-180, 180, "lon"),
  city: z
    .string()
    .optional()
    .transform((val) => (val ? sanitizeText(val, 120) || "Selected Location" : "Selected Location")),
  mock: z
    .string()
    .optional()
    .transform((val) => val === "1"),
});

/**
 * Strict query schema for GET /api/geocode supporting either ?q= or ?lat=&lon=.
 */
export const GeocodeQuerySchema = z.union([
  z.object({
    mode: z.literal("reverse"),
    lat: finiteCoord(-90, 90, "lat"),
    lon: finiteCoord(-180, 180, "lon"),
  }),
  z.object({
    mode: z.literal("search"),
    q: z
      .string()
      .transform((v) => sanitizeText(v, 120))
      .refine((v) => v.length >= 2, {
        message: "Query parameter 'q' must be at least 2 characters",
      }),
  }),
]);

export type ValidationOutcome<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; details: string[] };

/**
 * Validates unknown input against a Zod schema and returns safe, generic error details.
 */
export function validateWithSchema<T>(
  schema: z.ZodType<T, z.ZodTypeDef, unknown>,
  input: unknown,
  genericError: string
): ValidationOutcome<T> {
  const result = schema.safeParse(input);
  if (result.success) {
    return { ok: true, data: result.data };
  }
  return {
    ok: false,
    error: genericError,
    details: result.error.issues.map((issue) => `${issue.path.join(".") || "input"}: ${issue.message}`),
  };
}
