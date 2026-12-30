import { NextRequest } from 'next/server';
import {
  enforceApiRateLimit,
  logOperationalEvent,
  secureJsonResponse,
} from '@/lib/server/security';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const startMs = Date.now();
  const rateLimited = enforceApiRateLimit(req.headers, '/api/health', startMs);
  if (rateLimited) return rateLimited;

  const configured = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 0);
  logOperationalEvent({
    route: '/api/health',
    status: 200,
    latencyMs: Date.now() - startMs,
  });

  return secureJsonResponse({
    ok: true,
    service: 'brief-ready-api',
    geminiConfigured: configured,
  });
}
