import { NextRequest } from 'next/server';
import { z } from 'zod';
import { runImageOcrExtraction, GeminiServiceError } from '@/lib/server/gemini';
import {
  MAX_IMAGE_JSON_BODY_BYTES,
  enforceApiRateLimit,
  logOperationalEvent,
  secureJsonResponse,
  validateImageUploadPayload,
} from '@/lib/server/security';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ExtractImageSchema = z.object({
  imageBase64: z.string().min(16, 'Image payload is required.'),
  mimeType: z.string().min(1, 'Image MIME type is required.'),
});

export async function POST(req: NextRequest) {
  const startMs = Date.now();
  const route = '/api/extract-image';

  const rateLimited = enforceApiRateLimit(req.headers, route, startMs);
  if (rateLimited) return rateLimited;

  const contentLengthHeader = req.headers.get('content-length');
  if (contentLengthHeader) {
    const lengthNum = Number(contentLengthHeader);
    if (Number.isFinite(lengthNum) && lengthNum > MAX_IMAGE_JSON_BODY_BYTES) {
      logOperationalEvent({ route, status: 413, latencyMs: Date.now() - startMs, errorCode: 'PAYLOAD_TOO_LARGE' });
      return secureJsonResponse(
        { error: 'Screenshot payload exceeds the 6MB transfer cap.', code: 'PAYLOAD_TOO_LARGE' },
        { status: 413 }
      );
    }
  }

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

  const parsed = ExtractImageSchema.safeParse(body);
  if (!parsed.success) {
    logOperationalEvent({ route, status: 400, latencyMs: Date.now() - startMs, errorCode: 'VALIDATION_ERROR' });
    return secureJsonResponse(
      { error: 'Missing image data or MIME type.', code: 'VALIDATION_ERROR' },
      { status: 400 }
    );
  }

  const validatedImage = validateImageUploadPayload(
    parsed.data.imageBase64,
    parsed.data.mimeType
  );
  if (!validatedImage.ok) {
    logOperationalEvent({ route, status: 400, latencyMs: Date.now() - startMs, errorCode: 'INVALID_IMAGE' });
    return secureJsonResponse(
      { error: validatedImage.error, code: 'INVALID_IMAGE' },
      { status: 400 }
    );
  }

  try {
    const { extractedText, modelUsed } = await runImageOcrExtraction({
      cleanBase64: validatedImage.cleanBase64,
      mimeType: parsed.data.mimeType,
    });

    const latencyMs = Date.now() - startMs;
    logOperationalEvent({ route, status: 200, latencyMs });

    return secureJsonResponse({
      extractedText,
      modelUsed,
      latencyMs,
    });
  } catch (err) {
    const latencyMs = Date.now() - startMs;
    if (err instanceof GeminiServiceError) {
      logOperationalEvent({ route, status: err.status, latencyMs, errorCode: err.code });
      return secureJsonResponse({ error: err.message, code: err.code }, { status: err.status });
    }
    logOperationalEvent({ route, status: 500, latencyMs, errorCode: 'INTERNAL_ERROR' });
    return secureJsonResponse(
      { error: 'Unexpected server error while reading screenshot.', code: 'INTERNAL_ERROR' },
      { status: 500 }
    );
  }
}
