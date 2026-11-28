/**
 * Composed API route guard enforcing allowed HTTP methods, per-IP rate limiting,
 * 16 KB body size capping, Zod schema validation, and safe non-leaking error responses.
 */

import { NextRequest, NextResponse } from "next/server";
import type { z } from "zod";
import { DEFAULT_MAX_BODY_BYTES, readBoundedJsonBody } from "./bodyLimit";
import { checkRateLimit, extractClientIp, type RateLimitConfig } from "./rateLimit";
import { validateWithSchema } from "./validate";

export type AllowedHttpMethod = "GET" | "POST";

export interface ApiGuardOptions<TBody = undefined> {
  allowedMethods: readonly AllowedHttpMethod[];
  rateLimit: RateLimitConfig;
  maxBodyBytes?: number;
  bodySchema?: z.ZodType<TBody, z.ZodTypeDef, unknown>;
  invalidBodyMessage?: string;
}

export interface GuardedRequestContext<TBody = undefined> {
  req: NextRequest;
  clientIp: string;
  body: TBody;
}

/**
 * Wraps a Next.js App Router handler with method checks, sliding-window rate limits,
 * bounded JSON parsing, Zod validation, and safe error handling.
 */
export function withApiGuards<TBody = undefined>(
  options: ApiGuardOptions<TBody>,
  handler: (ctx: GuardedRequestContext<TBody>) => Promise<NextResponse>
): (req: NextRequest) => Promise<NextResponse> {
  return async (req: NextRequest): Promise<NextResponse> => {
    const method = req.method.toUpperCase() as AllowedHttpMethod;
    if (!options.allowedMethods.includes(method)) {
      return NextResponse.json(
        { error: "Method not allowed." },
        { status: 405, headers: { Allow: options.allowedMethods.join(", ") } }
      );
    }

    const clientIp = extractClientIp(req.headers);
    const limit = checkRateLimit(clientIp, options.rateLimit);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Too many requests. Please try again shortly." },
        {
          status: 429,
          headers: {
            "Retry-After": String(limit.retryAfterSec),
            "X-RateLimit-Remaining": "0",
          },
        }
      );
    }

    let validatedBody = undefined as TBody;
    if (options.bodySchema) {
      const readRes = await readBoundedJsonBody(req, options.maxBodyBytes ?? DEFAULT_MAX_BODY_BYTES);
      if (!readRes.ok) {
        return NextResponse.json({ error: readRes.error }, { status: readRes.status });
      }
      const validation = validateWithSchema(
        options.bodySchema,
        readRes.data,
        options.invalidBodyMessage ?? "Invalid request payload."
      );
      if (!validation.ok) {
        return NextResponse.json(
          { error: validation.error, details: validation.details },
          { status: 400 }
        );
      }
      validatedBody = validation.data;
    }

    try {
      const response = await handler({ req, clientIp, body: validatedBody });
      response.headers.set("X-RateLimit-Remaining", String(limit.remaining));
      return response;
    } catch {
      return NextResponse.json(
        { error: "Internal server error." },
        { status: 500 }
      );
    }
  };
}
