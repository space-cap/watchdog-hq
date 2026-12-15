import { NextRequest, NextResponse } from 'next/server';
import {
  OPS_COOKIE_NAME,
  OPS_SESSION_TTL_SECONDS,
  checkPinRateLimit,
  clearPinFailures,
  createOpsSessionToken,
  getClientIp,
  isValidPortalKey,
  recordAdminAuditLog,
  recordPinFailure,
  verifyBaseOpsAdmin,
  verifyOpsPin,
} from '@/lib/ops-auth';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const portalKey = typeof body?.portalKey === 'string' ? body.portalKey : '';
    const pin = typeof body?.pin === 'string' ? body.pin : '';

    if (!isValidPortalKey(portalKey)) {
      return NextResponse.json({ error: 'Not Found' }, { status: 404 });
    }

    const base = await verifyBaseOpsAdmin();
    if (!base.ok || !base.userId || !base.email) {
      return NextResponse.json({ error: 'Not Found' }, { status: 404 });
    }

    const ip = getClientIp(request);
    const rateKey = `${base.email}:${ip}`;
    const rateCheck = checkPinRateLimit(rateKey);
    if (!rateCheck.allowed) {
      return NextResponse.json(
        {
          error: 'Too Many Requests',
          message: `2차 인증 시도가 너무 많습니다. ${rateCheck.retryAfterSec}초 후에 다시 시도해 주세요.`,
        },
        { status: 429 }
      );
    }

    if (!verifyOpsPin(pin)) {
      recordPinFailure(rateKey);
      await recordAdminAuditLog({
        adminUserId: base.userId,
        adminEmail: base.email,
        action: 'OPS_PIN_FAILED',
        targetType: 'ops_session',
        detail: { reason: 'invalid_pin' },
        ipAddress: ip,
      });
      return NextResponse.json(
        { error: 'Unauthorized', message: '2차 관리자 패스프레이즈가 일치하지 않습니다.' },
        { status: 401 }
      );
    }

    clearPinFailures(rateKey);
    const token = createOpsSessionToken(base.userId, base.email);

    await recordAdminAuditLog({
      adminUserId: base.userId,
      adminEmail: base.email,
      action: 'OPS_LOGIN_SUCCESS',
      targetType: 'ops_session',
      ipAddress: ip,
    });

    const response = NextResponse.json({ status: 'ok' });
    response.cookies.set(OPS_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'strict',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: OPS_SESSION_TTL_SECONDS,
    });
    return response;
  } catch {
    return NextResponse.json({ error: 'Bad Request' }, { status: 400 });
  }
}

export async function DELETE() {
  const response = NextResponse.json({ status: 'ok' });
  response.cookies.set(OPS_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  });
  return response;
}
