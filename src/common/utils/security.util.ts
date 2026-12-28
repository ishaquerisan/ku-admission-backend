import * as crypto from 'crypto';
import { RequestWithContext } from '../decorators/current-user.decorator';

export function sha256Hash(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

export function generateSecureToken(bytes = 48): string {
  return crypto.randomBytes(bytes).toString('hex');
}

const SENSITIVE_KEY_PATTERN =
  /password|secret|token|hash|authorization|cookie|credential/i;

export function redactSensitiveData(
  input: unknown,
  depth = 0,
): unknown {
  if (depth > 5 || input === null || input === undefined) {
    return input;
  }
  if (Array.isArray(input)) {
    return input.map((item) => redactSensitiveData(item, depth + 1));
  }
  if (typeof input === 'object') {
    const result: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(input as Record<string, unknown>)) {
      if (SENSITIVE_KEY_PATTERN.test(key)) {
        result[key] = '[REDACTED]';
      } else {
        result[key] = redactSensitiveData(val, depth + 1);
      }
    }
    return result;
  }
  return input;
}

export interface RequestMeta {
  ipAddress: string | null;
  userAgent: string | null;
  requestId: string | null;
}

export function extractRequestMeta(req: RequestWithContext): RequestMeta {
  const forwarded = req.headers['x-forwarded-for'];
  const ip =
    typeof forwarded === 'string'
      ? forwarded.split(',')[0].trim()
      : req.ip || req.socket?.remoteAddress || null;
  const userAgent =
    typeof req.headers['user-agent'] === 'string'
      ? req.headers['user-agent'].slice(0, 512)
      : null;

  return {
    ipAddress: ip ? ip.slice(0, 64) : null,
    userAgent,
    requestId: req.requestId || null,
  };
}

export function buildPaginationMeta(
  page: number,
  limit: number,
  totalItems: number,
) {
  return {
    page,
    limit,
    totalItems,
    totalPages: Math.max(1, Math.ceil(totalItems / limit)),
  };
}
