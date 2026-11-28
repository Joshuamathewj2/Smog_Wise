/**
 * Strict request body byte-size enforcement (default 16 KB) and safe JSON parsing.
 */

export const DEFAULT_MAX_BODY_BYTES = 16 * 1024;

export type ReadJsonBodyResult =
  | { ok: true; data: unknown; bytes: number }
  | { ok: false; status: 400 | 413; error: string };

/**
 * Reads and parses a JSON request body while enforcing a hard byte limit on both
 * the `Content-Length` header and the actual UTF-8 payload read from the stream.
 */
export async function readBoundedJsonBody(
  req: Request,
  maxBytes: number = DEFAULT_MAX_BODY_BYTES
): Promise<ReadJsonBodyResult> {
  const headerLen = req.headers.get("content-length");
  if (headerLen !== null) {
    const declared = Number(headerLen);
    if (Number.isFinite(declared) && declared > maxBytes) {
      return {
        ok: false,
        status: 413,
        error: `Request payload exceeds the ${Math.round(maxBytes / 1024)} KB limit.`,
      };
    }
  }

  let rawText: string;
  try {
    rawText = await req.text();
  } catch {
    return { ok: false, status: 400, error: "Could not read request body." };
  }

  const actualBytes = new TextEncoder().encode(rawText).byteLength;
  if (actualBytes > maxBytes) {
    return {
      ok: false,
      status: 413,
      error: `Request payload exceeds the ${Math.round(maxBytes / 1024)} KB limit.`,
    };
  }

  try {
    const parsed: unknown = JSON.parse(rawText);
    return { ok: true, data: parsed, bytes: actualBytes };
  } catch {
    return { ok: false, status: 400, error: "Invalid JSON request body." };
  }
}
