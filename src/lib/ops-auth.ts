import crypto from 'crypto';
import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { DB_TYPE, pool, queryDB } from '@/lib/db';

export const OPS_COOKIE_NAME = 'ops_session';
export const OPS_SESSION_TTL_SECONDS = 2 * 60 * 60; // 2 hours

const MAX_PIN_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000; // 15 minutes

const pinFailureMap = new Map<string, { count: number; blockedUntil: number }>();

export interface OpsAdminContext {
  userId: string;
  email: string;
  name: string;
  ipAddress: string;
}

function sha256Buffer(value: string): Buffer {
  return crypto.createHash('sha256').update(value, 'utf8').digest();
}

function safeEqual(a: string, b: string): boolean {
  if (!a || !b) return false;
  return crypto.timingSafeEqual(sha256Buffer(a), sha256Buffer(b));
}

function getSigningKey(): Buffer {
  const secret = process.env.NEXTAUTH_SECRET || 'fallback-dev-secret';
  const portalKey = process.env.ADMIN_PORTAL_KEY || '';
  return crypto
    .createHash('sha256')
    .update(`${secret}:${portalKey}:watchdog-ops-session`, 'utf8')
    .digest();
}

export function getClientIp(request: NextRequest): string {
  const fwd = request.headers.get('x-forwarded-for');
  if (fwd) {
    return fwd.split(',')[0].trim();
  }
  return request.headers.get('x-real-ip') || 'unknown';
}

export function getAllowedAdminEmails(): Set<string> {
  const raw = process.env.ADMIN_EMAILS || '';
  return new Set(
    raw
      .split(',')
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean)
  );
}

export function isValidPortalKey(candidate: string): boolean {
  const expected = process.env.ADMIN_PORTAL_KEY || '';
  if (expected.length < 12) return false;
  return safeEqual(candidate, expected);
}

export function verifyOpsPin(pinInput: string): boolean {
  const expected = process.env.ADMIN_PIN || '';
  if (expected.length < 6) return false;
  return safeEqual(pinInput, expected);
}

export function checkPinRateLimit(key: string): { allowed: boolean; retryAfterSec: number } {
  const record = pinFailureMap.get(key);
  if (!record) return { allowed: true, retryAfterSec: 0 };

  const now = Date.now();
  if (record.blockedUntil > now) {
    return {
      allowed: false,
      retryAfterSec: Math.ceil((record.blockedUntil - now) / 1000),
    };
  }

  if (record.blockedUntil > 0 && record.blockedUntil <= now) {
    pinFailureMap.delete(key);
  }
  return { allowed: true, retryAfterSec: 0 };
}

export function recordPinFailure(key: string): void {
  const current = pinFailureMap.get(key) || { count: 0, blockedUntil: 0 };
  const nextCount = current.count + 1;
  const blockedUntil = nextCount >= MAX_PIN_ATTEMPTS ? Date.now() + LOCKOUT_MS : 0;
  pinFailureMap.set(key, { count: nextCount, blockedUntil });
}

export function clearPinFailures(key: string): void {
  pinFailureMap.delete(key);
}

export function createOpsSessionToken(userId: string, email: string): string {
  const exp = Date.now() + OPS_SESSION_TTL_SECONDS * 1000;
  const payloadObj = { uid: userId, email: email.toLowerCase(), exp };
  const payloadB64 = Buffer.from(JSON.stringify(payloadObj), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', getSigningKey()).update(payloadB64).digest('hex');
  return `${payloadB64}.${sig}`;
}

export function verifyOpsSessionToken(
  token: string | undefined,
  expectedUserId: string,
  expectedEmail: string
): boolean {
  if (!token) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;

  const [payloadB64, sigHex] = parts;
  const expectedSig = crypto
    .createHmac('sha256', getSigningKey())
    .update(payloadB64)
    .digest('hex');

  if (!safeEqual(sigHex, expectedSig)) return false;

  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as {
      uid: string;
      email: string;
      exp: number;
    };
    if (!parsed || typeof parsed.exp !== 'number' || parsed.exp <= Date.now()) {
      return false;
    }
    return (
      String(parsed.uid) === String(expectedUserId) &&
      parsed.email === expectedEmail.toLowerCase()
    );
  } catch {
    return false;
  }
}

/**
 * Layer 1-3 verification: NextAuth session + ADMIN_EMAILS whitelist + live DB role === 'admin'.
 */
export async function verifyBaseOpsAdmin(): Promise<{
  ok: boolean;
  userId?: string;
  email?: string;
  name?: string;
}> {
  const session = await getServerSession(authOptions);
  const email = session?.user?.email?.toLowerCase().trim();
  if (!email) {
    return { ok: false };
  }

  const allowedEmails = getAllowedAdminEmails();
  if (!allowedEmails.has(email)) {
    return { ok: false };
  }

  const users = await queryDB<{
    id: string;
    email: string;
    name: string | null;
    role: string | null;
  }>('SELECT id, email, name, role FROM users WHERE email = $1', [email]);

  const user = users && users[0];
  if (!user || user.role !== 'admin') {
    return { ok: false };
  }

  return {
    ok: true,
    userId: String(user.id),
    email: user.email,
    name: user.name || user.email.split('@')[0],
  };
}

/**
 * Full Layer 1-4 verification for /api/ops/* endpoints (includes ops_session cookie and Origin check).
 */
export async function requireOpsAdmin(request: NextRequest): Promise<OpsAdminContext | null> {
  // CSRF Origin check on mutating requests
  if (['POST', 'PATCH', 'PUT', 'DELETE'].includes(request.method)) {
    const origin = request.headers.get('origin');
    const host = request.headers.get('host');
    if (origin && host) {
      try {
        const originHost = new URL(origin).host;
        if (originHost !== host) {
          return null;
        }
      } catch {
        return null;
      }
    }
  }

  const base = await verifyBaseOpsAdmin();
  if (!base.ok || !base.userId || !base.email) {
    return null;
  }

  const opsCookie = request.cookies.get(OPS_COOKIE_NAME)?.value;
  if (!verifyOpsSessionToken(opsCookie, base.userId, base.email)) {
    return null;
  }

  return {
    userId: base.userId,
    email: base.email,
    name: base.name || base.email,
    ipAddress: getClientIp(request),
  };
}

export async function recordAdminAuditLog(entry: {
  adminUserId: string;
  adminEmail: string;
  action: string;
  targetType: string;
  targetId?: string | number | null;
  detail?: Record<string, unknown>;
  ipAddress?: string;
}): Promise<void> {
  const detailJson = JSON.stringify(entry.detail || {});
  const targetIdStr = entry.targetId !== undefined && entry.targetId !== null ? String(entry.targetId) : null;

  if (DB_TYPE === 'postgres') {
    await pool.query(
      `INSERT INTO admin_audit_logs (
         admin_user_id, admin_email, action, target_type, target_id, detail, ip_address
       ) VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7)`,
      [
        entry.adminUserId,
        entry.adminEmail,
        entry.action,
        entry.targetType,
        targetIdStr,
        detailJson,
        entry.ipAddress || null,
      ]
    );
    return;
  }

  await queryDB(
    `INSERT INTO admin_audit_logs (
       admin_user_id, admin_email, action, target_type, target_id, detail, ip_address
     ) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [
      entry.adminUserId,
      entry.adminEmail,
      entry.action,
      entry.targetType,
      targetIdStr,
      detailJson,
      entry.ipAddress || null,
    ]
  );
}
