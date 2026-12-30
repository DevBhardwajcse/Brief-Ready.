import { NextRequest } from 'next/server';
import { z } from 'zod';
import { runGroundedAudit, GeminiServiceError } from '@/lib/server/gemini';
import {
  ALLOWED_PROJECT_TYPES,
  ALLOWED_TONES,
  MAX_FOLLOWUP_TEXT_CHARS,
  MAX_RAW_TEXT_CHARS,
  MIN_RAW_TEXT_CHARS,
  enforceApiRateLimit,
  logOperationalEvent,
  secureJsonResponse,
} from '@/lib/server/security';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const AuditRequestSchema = z.object({
  rawText: z
    .string()
    .trim()
    .min(MIN_RAW_TEXT_CHARS, `Please enter at least ${MIN_RAW_TEXT_CHARS} characters to audit.`)
    .max(MAX_RAW_TEXT_CHARS, `Client request exceeds ${MAX_RAW_TEXT_CHARS} characters.`),
  followUpText: z
    .string()
    .max(MAX_FOLLOWUP_TEXT_CHARS, `Follow-up reply exceeds ${MAX_FOLLOWUP_TEXT_CHARS} characters.`)
    .optional(),
  projectType: z.enum(ALLOWED_PROJECT_TYPES).default('General'),
  tone: z.enum(ALLOWED_TONES).default('Direct Agency'),
  deepAudit: z.boolean().default(false),
});

export async function POST(req: NextRequest) {
  const startMs = Date.now();
  const route = '/api/audit';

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

  const parsed = AuditRequestSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message ?? 'Invalid audit request parameters.';
    logOperationalEvent({ route, status: 400, latencyMs: Date.now() - startMs, errorCode: 'VALIDATION_ERROR' });
    return secureJsonResponse(
      { error: firstIssue, code: 'VALIDATION_ERROR' },
      { status: 400 }
    );
  }

  try {
    const { data, modelUsed } = await runGroundedAudit({
      rawText: parsed.data.rawText,
      followUpText: parsed.data.followUpText?.trim() || undefined,
      projectType: parsed.data.projectType,
      tone: parsed.data.tone,
      deepAudit: parsed.data.deepAudit,
    });

    const latencyMs = Date.now() - startMs;
    logOperationalEvent({ route, status: 200, latencyMs });

    return secureJsonResponse({
      audit: data,
      meta: {
        modelUsed,
        latencyMs,
        deepAudit: parsed.data.deepAudit,
      },
    });
  } catch (err) {
    const latencyMs = Date.now() - startMs;
    if (err instanceof GeminiServiceError) {
      logOperationalEvent({ route, status: err.status, latencyMs, errorCode: err.code });
      return secureJsonResponse(
        { error: err.message, code: err.code },
        { status: err.status }
      );
    }
    logOperationalEvent({ route, status: 500, latencyMs, errorCode: 'INTERNAL_ERROR' });
    return secureJsonResponse(
      { error: 'Unexpected server error while auditing scope.', code: 'INTERNAL_ERROR' },
      { status: 500 }
    );
  }
}
