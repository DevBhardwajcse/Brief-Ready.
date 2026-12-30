import { NextResponse } from 'next/server';

export const MAX_RAW_TEXT_CHARS = 12_000;
export const MIN_RAW_TEXT_CHARS = 10;
export const MAX_FOLLOWUP_TEXT_CHARS = 6_000;
export const MAX_IMAGE_BYTES = 4 * 1024 * 1024; // 4MB decoded
export const MAX_IMAGE_JSON_BODY_BYTES = 6 * 1024 * 1024; // 6MB base64 payload

export const ALLOWED_IMAGE_MIMES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
]);

export const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
export const RATE_LIMIT_MAX_REQUESTS = 25;
const RATE_LIMIT_MAX_IPS = 5_000;

export const ALLOWED_PROJECT_TYPES = [
  'General',
  'Web App',
  'Marketing Website',
  'Mobile App',
  'Design / Branding',
] as const;

export const ALLOWED_TONES = [
  'Direct Agency',
  'Friendly Freelancer',
  'Formal Enterprise',
] as const;

interface RateLimitBucket {
  timestamps: number[];
}

const ipBuckets = new Map<string, RateLimitBucket>();

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

/**
 * Lightweight in-memory sliding-window IP rate limiter.
 * Prunes stale timestamps and bounds map size to prevent memory growth.
 */
export function checkRateLimit(
  ipKey: string,
  now: number = Date.now(),
  maxRequests: number = RATE_LIMIT_MAX_REQUESTS,
  windowMs: number = RATE_LIMIT_WINDOW_MS
): RateLimitResult {
  const cutoff = now - windowMs;

  if (ipBuckets.size > RATE_LIMIT_MAX_IPS) {
    for (const [key, bucket] of ipBuckets.entries()) {
      const fresh = bucket.timestamps.filter((t) => t > cutoff);
      if (fresh.length === 0) {
        ipBuckets.delete(key);
      } else {
        bucket.timestamps = fresh;
      }
    }
    if (ipBuckets.size > RATE_LIMIT_MAX_IPS) {
      const oldestKey = ipBuckets.keys().next().value;
      if (oldestKey !== undefined) {
        ipBuckets.delete(oldestKey);
      }
    }
  }

  const normalizedKey = (ipKey || 'unknown').slice(0, 128);
  const existing = ipBuckets.get(normalizedKey);
  const fresh = existing ? existing.timestamps.filter((t) => t > cutoff) : [];

  if (fresh.length >= maxRequests) {
    const oldestInWindow = fresh[0];
    const retryAfterMs = Math.max(1_000, oldestInWindow + windowMs - now);
    ipBuckets.set(normalizedKey, { timestamps: fresh });
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.ceil(retryAfterMs / 1000),
    };
  }

  fresh.push(now);
  ipBuckets.set(normalizedKey, { timestamps: fresh });

  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - fresh.length),
    retryAfterSeconds: 0,
  };
}

/** Clear rate limit state (used in unit tests). */
export function resetRateLimitStore(): void {
  ipBuckets.clear();
}

export function extractClientIp(headers: Headers): string {
  const forwarded = headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  const realIp = headers.get('x-real-ip')?.trim();
  if (realIp) return realIp;
  return 'local-client';
}

/**
 * Strip non-printable ASCII control characters while preserving newline (\n),
 * carriage return (\r), and tab (\t).
 */
export function stripControlCharacters(input: string): string {
  return input.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');
}

/**
 * Neutralize embedded closing/opening untrusted XML tags so user input cannot
 * break out of our prompt-injection sandbox delimiters.
 */
export function escapeUntrustedXmlTags(input: string): string {
  return input.replace(
    /<\s*(\/?)\s*(untrusted_initial_message|untrusted_followup_message|untrusted_client_message)\b([^>]*)>/gi,
    (_match, slash: string, tag: string, rest: string) =>
      `&lt;${slash}${tag}${rest}&gt;`
  );
}

export function wrapUntrustedClientBlock(
  tagName: 'untrusted_initial_message' | 'untrusted_followup_message',
  raw: string
): string {
  const cleaned = escapeUntrustedXmlTags(stripControlCharacters(raw)).trim();
  return `<${tagName}>\n${cleaned}\n</${tagName}>`;
}

/**
 * Inspect base64-decoded image header bytes to verify the claimed MIME type.
 */
export function verifyImageMagicBytes(buffer: Buffer, claimedMime: string): boolean {
  if (buffer.length < 12) return false;
  if (claimedMime === 'image/png') {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    );
  }
  if (claimedMime === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (claimedMime === 'image/webp') {
    const riff = buffer.subarray(0, 4).toString('ascii');
    const webp = buffer.subarray(8, 12).toString('ascii');
    return riff === 'RIFF' && webp === 'WEBP';
  }
  return false;
}

export function validateImageUploadPayload(
  base64Data: string,
  mimeType: string
): { ok: true; cleanBase64: string; byteLength: number } | { ok: false; error: string } {
  if (!ALLOWED_IMAGE_MIMES.has(mimeType)) {
    return {
      ok: false,
      error: 'Unsupported image format. Please upload a PNG, JPEG, or WEBP screenshot.',
    };
  }
  if (typeof base64Data !== 'string' || base64Data.trim().length === 0) {
    return { ok: false, error: 'Image payload is empty.' };
  }

  const stripped = base64Data.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '').trim();
  if (!/^[A-Za-z0-9+/=\s]+$/.test(stripped)) {
    return { ok: false, error: 'Invalid base64 image encoding.' };
  }

  const compact = stripped.replace(/\s+/g, '');
  const estimatedBytes = Math.floor((compact.length * 3) / 4);
  if (estimatedBytes > MAX_IMAGE_BYTES + 16) {
    return {
      ok: false,
      error: 'Image exceeds the 4MB maximum size limit.',
    };
  }

  const buffer = Buffer.from(compact, 'base64');
  if (buffer.byteLength === 0 || buffer.byteLength > MAX_IMAGE_BYTES) {
    return {
      ok: false,
      error: 'Image exceeds the 4MB maximum size limit.',
    };
  }

  if (!verifyImageMagicBytes(buffer, mimeType)) {
    return {
      ok: false,
      error: 'Uploaded file signature does not match its declared image MIME type.',
    };
  }

  return { ok: true, cleanBase64: compact, byteLength: buffer.byteLength };
}

/**
 * Zero-PII operational logger.
 * NEVER accepts or logs request bodies, client messages, OCR text, or AI responses.
 */
export function logOperationalEvent(meta: {
  route: string;
  status: number;
  latencyMs: number;
  errorCode?: string;
}): void {
  const parts = [
    `[api]`,
    `route=${meta.route}`,
    `status=${meta.status}`,
    `latencyMs=${meta.latencyMs}`,
  ];
  if (meta.errorCode) {
    parts.push(`code=${meta.errorCode}`);
  }
  if (meta.status >= 500) {
    console.error(parts.join(' '));
  } else {
    console.info(parts.join(' '));
  }
}

export const STRICT_API_HEADERS: Record<string, string> = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'X-XSS-Protection': '0',
  'Cache-Control': 'no-store',
  'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
};

export function secureJsonResponse(
  body: unknown,
  init?: { status?: number; extraHeaders?: Record<string, string> }
): NextResponse {
  return NextResponse.json(body, {
    status: init?.status ?? 200,
    headers: {
      ...STRICT_API_HEADERS,
      ...(init?.extraHeaders ?? {}),
    },
  });
}

export function enforceApiRateLimit(headers: Headers, route: string, startMs: number): NextResponse | null {
  const ip = extractClientIp(headers);
  const result = checkRateLimit(ip);
  if (!result.allowed) {
    logOperationalEvent({
      route,
      status: 429,
      latencyMs: Date.now() - startMs,
      errorCode: 'RATE_LIMITED',
    });
    return secureJsonResponse(
      {
        error: `Rate limit reached (${RATE_LIMIT_MAX_REQUESTS} requests per 10 minutes). Please wait ${result.retryAfterSeconds}s and retry.`,
        code: 'RATE_LIMITED',
        retryAfterSeconds: result.retryAfterSeconds,
      },
      {
        status: 429,
        extraHeaders: { 'Retry-After': String(result.retryAfterSeconds) },
      }
    );
  }
  return null;
}
