import crypto from 'crypto';
import { NextRequest } from 'next/server';
import { DB_TYPE, pool, queryDB } from '@/lib/db';

const memoryRateMap = new Map<string, { count: number; windowStartMs: number }>();

export function extractClientIp(request: NextRequest): string {
  const fwd = request.headers.get('x-forwarded-for');
  if (fwd) {
    return fwd.split(',')[0].trim();
  }
  return request.headers.get('x-real-ip') || 'unknown';
}

function hashRateKey(namespace: string, identifier: string): string {
  const digest = crypto
    .createHash('sha256')
    .update(`${namespace}:${identifier}`)
    .digest('hex')
    .slice(0, 48);
  return `${namespace}:${digest}`;
}

export interface RateLimitResult {
  allowed: boolean;
  retryAfterSec: number;
  remaining: number;
}

/**
 * Atomic PostgreSQL-backed fixed-window rate limiter with SQLite & memory fallback.
 */
export async function checkAuthRateLimit(
  namespace: string,
  identifier: string,
  maxAttempts: number,
  windowSeconds: number
): Promise<RateLimitResult> {
  const rateKey = hashRateKey(namespace, identifier);
  const nowMs = Date.now();

  try {
    if (DB_TYPE === 'postgres') {
      const res = await pool.query<{ attempt_count: number; window_start: string }>(
        `INSERT INTO auth_rate_limits (rate_key, attempt_count, window_start)
         VALUES ($1, 1, NOW())
         ON CONFLICT (rate_key) DO UPDATE SET
           attempt_count = CASE
             WHEN auth_rate_limits.window_start < NOW() - ($2 * INTERVAL '1 second') THEN 1
             ELSE auth_rate_limits.attempt_count + 1
           END,
           window_start = CASE
             WHEN auth_rate_limits.window_start < NOW() - ($2 * INTERVAL '1 second') THEN NOW()
             ELSE auth_rate_limits.window_start
           END
         RETURNING attempt_count, window_start`,
        [rateKey, windowSeconds]
      );

      const row = res.rows[0];
      if (row) {
        const count = Number(row.attempt_count);
        const startMs = new Date(row.window_start).getTime();
        const resetSec = Math.max(1, Math.ceil((startMs + windowSeconds * 1000 - nowMs) / 1000));
        return {
          allowed: count <= maxAttempts,
          retryAfterSec: count <= maxAttempts ? 0 : resetSec,
          remaining: Math.max(0, maxAttempts - count),
        };
      }
    } else {
      const rows = await queryDB<{ attempt_count: number; window_start: string }>(
        'SELECT attempt_count, window_start FROM auth_rate_limits WHERE rate_key = $1',
        [rateKey]
      );
      const existing = rows[0];
      if (!existing) {
        await queryDB(
          'INSERT INTO auth_rate_limits (rate_key, attempt_count, window_start) VALUES ($1, $2, $3)',
          [rateKey, 1, new Date(nowMs).toISOString()]
        );
        return { allowed: true, retryAfterSec: 0, remaining: Math.max(0, maxAttempts - 1) };
      }

      const startMs = new Date(existing.window_start).getTime();
      if (Number.isNaN(startMs) || nowMs - startMs >= windowSeconds * 1000) {
        await queryDB(
          'UPDATE auth_rate_limits SET attempt_count = $1, window_start = $2 WHERE rate_key = $3',
          [1, new Date(nowMs).toISOString(), rateKey]
        );
        return { allowed: true, retryAfterSec: 0, remaining: Math.max(0, maxAttempts - 1) };
      }

      const nextCount = Number(existing.attempt_count) + 1;
      await queryDB('UPDATE auth_rate_limits SET attempt_count = $1 WHERE rate_key = $2', [
        nextCount,
        rateKey,
      ]);
      const resetSec = Math.max(1, Math.ceil((startMs + windowSeconds * 1000 - nowMs) / 1000));
      return {
        allowed: nextCount <= maxAttempts,
        retryAfterSec: nextCount <= maxAttempts ? 0 : resetSec,
        remaining: Math.max(0, maxAttempts - nextCount),
      };
    }
  } catch (err) {
    console.warn('[rate-limit] DB error, using in-memory fallback:', err);
  }

  // In-memory fallback
  const rec = memoryRateMap.get(rateKey);
  if (!rec || nowMs - rec.windowStartMs >= windowSeconds * 1000) {
    memoryRateMap.set(rateKey, { count: 1, windowStartMs: nowMs });
    return { allowed: true, retryAfterSec: 0, remaining: Math.max(0, maxAttempts - 1) };
  }

  rec.count += 1;
  const resetSec = Math.max(1, Math.ceil((rec.windowStartMs + windowSeconds * 1000 - nowMs) / 1000));
  return {
    allowed: rec.count <= maxAttempts,
    retryAfterSec: rec.count <= maxAttempts ? 0 : resetSec,
    remaining: Math.max(0, maxAttempts - rec.count),
  };
}
