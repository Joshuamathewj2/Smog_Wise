/**
 * CSRF and same-origin admission controls for state-processing POST endpoints.
 */

export type CsrfCheckResult = { ok: true } | { ok: false; status: 403 | 415; error: string };

/**
 * Verifies that a mutation request carries `Content-Type: application/json` and originates
 * from the same origin when browser `Sec-Fetch-Site` or `Origin` headers are present.
 */
export function verifyMutationOriginAndContentType(req: Request): CsrfCheckResult {
  const contentType = (req.headers.get("content-type") ?? "").toLowerCase();
  if (!contentType.includes("application/json")) {
    return {
      ok: false,
      status: 415,
      error: "Content-Type must be application/json.",
    };
  }

  const secFetchSite = req.headers.get("sec-fetch-site")?.toLowerCase().trim();
  if (
    secFetchSite &&
    secFetchSite !== "same-origin" &&
    secFetchSite !== "same-site" &&
    secFetchSite !== "none"
  ) {
    return {
      ok: false,
      status: 403,
      error: "Cross-site requests are forbidden.",
    };
  }

  const origin = req.headers.get("origin")?.trim();
  if (origin) {
    if (origin === "null") {
      return {
        ok: false,
        status: 403,
        error: "Null origin requests are forbidden.",
      };
    }
    try {
      const reqOrigin = new URL(req.url).origin;
      if (origin !== reqOrigin) {
        return {
          ok: false,
          status: 403,
          error: "Cross-origin requests are forbidden.",
        };
      }
    } catch {
      return {
        ok: false,
        status: 403,
        error: "Invalid request origin.",
      };
    }
  }

  return { ok: true };
}
