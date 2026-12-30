import { NextRequest } from 'next/server';
import { z } from 'zod';
import { runGenericComparison, GeminiServiceError } from '@/lib/server/gemini';
import {
  MAX_RAW_TEXT_CHARS,
  MIN_RAW_TEXT_CHARS,
  enforceApiRateLimit,
  logOperationalEvent,
  secureJsonResponse,
} from '@/lib/server/security';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const CompareRequestSchema = z.object({
  rawText: z
    .string()
    .trim()
    .min(MIN_RAW_TEXT_CHARS, `Please enter at least ${MIN_RAW_TEXT_CHARS} characters.`)
    .max(MAX_RAW_TEXT_CHARS, `Client request exceeds ${MAX_RAW_TEXT_CHARS} characters.`),
});

export async function POST(req: NextRequest) {
  const startMs = Date.now();
  const route = '/api/compare-generic';

  const rateLimited = enforceApiRateLimit(req.headers, route, startMs);
  if (rateLimited) return rateLimited;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    logOperationalEvent({ route, status: 400, latencyMs: Date.now() - startMs, errorCode: 'INVALID_JSON' });
    return secureJsonResponse(
      { error: 'Invalid JSON request body.', code: 'INVALID_JSON' },
      { status: 400 }
    );
  }

  const parsed = CompareRequestSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message ?? 'Invalid comparison request.';
    logOperationalEvent({ route, status: 400, latencyMs: Date.now() - startMs, errorCode: 'VALIDATION_ERROR' });
    return secureJsonResponse(
      { error: firstIssue, code: 'VALIDATION_ERROR' },
      { status: 400 }
    );
  }

  try {
    const { genericResponse, modelUsed } = await runGenericComparison({
      rawText: parsed.data.rawText,
    });
    const latencyMs = Date.now() - startMs;
    logOperationalEvent({ route, status: 200, latencyMs });
    return secureJsonResponse({ genericResponse, modelUsed, latencyMs });
  } catch (err) {
    const latencyMs = Date.now() - startMs;
    if (err instanceof GeminiServiceError) {
      logOperationalEvent({ route, status: err.status, latencyMs, errorCode: err.code });
      return secureJsonResponse({ error: err.message, code: err.code }, { status: err.status });
    }
    logOperationalEvent({ route, status: 500, latencyMs, errorCode: 'INTERNAL_ERROR' });
    return secureJsonResponse(
      { error: 'Unexpected server error while generating comparison.', code: 'INTERNAL_ERROR' },
      { status: 500 }
    );
  }
}
