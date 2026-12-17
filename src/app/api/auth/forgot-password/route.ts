import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { DB_TYPE, pool, queryDB } from '@/lib/db';
import { isPasswordResetEmailConfigured, sendPasswordResetEmail } from '@/lib/mailer';
import { checkAuthRateLimit, extractClientIp } from '@/lib/rate-limit';
import { SITE_URL, SUPPORT_EMAIL } from '@/lib/site-config';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RESET_TTL_MS = 30 * 60 * 1000;

export async function POST(request: NextRequest) {
  try {
    const clientIp = extractClientIp(request);
    const rate = await checkAuthRateLimit('forgot', clientIp, 5, 15 * 60);
    if (!rate.allowed) {
      const waitMin = Math.max(1, Math.ceil(rate.retryAfterSec / 60));
      return NextResponse.json(
        {
          error: 'Too Many Requests',
          message: `요청이 너무 많습니다. 약 ${waitMin}분 후에 다시 시도해 주세요.`,
        },
        {
          status: 429,
          headers: { 'Retry-After': String(rate.retryAfterSec) },
        }
      );
    }

    if (process.env.NODE_ENV === 'production' && !isPasswordResetEmailConfigured()) {
      return NextResponse.json(
        {
          error: 'Service Unavailable',
          message: `이메일 발송 설정이 아직 완료되지 않았습니다. ${SUPPORT_EMAIL} 로 문의해 주세요.`,
        },
        { status: 503 }
      );
    }

    const body = await request.json();
    const email = typeof body?.email === 'string' ? body.email.toLowerCase().trim() : '';
    if (!EMAIL_REGEX.test(email)) {
      return NextResponse.json(
        { error: 'Bad Request', message: '올바른 이메일 주소를 입력해 주세요.' },
        { status: 400 }
      );
    }

    const genericSuccessMessage =
      '입력하신 이메일이 등록된 계정이라면 비밀번호 재설정 링크를 발송했습니다. 메일함(스팸함 포함)을 확인해 주세요.';

    const users = await queryDB<{
      id: string;
      email: string;
      name: string | null;
      password_hash: string | null;
    }>('SELECT id, email, name, password_hash FROM users WHERE email = $1 LIMIT 1', [email]);

    const user = users[0];
    if (!user || !user.password_hash) {
      return NextResponse.json({ status: 'ok', message: genericSuccessMessage });
    }

    const subs = await queryDB<{ status: string }>(
      'SELECT status FROM subscriptions WHERE user_id = $1 LIMIT 1',
      [user.id]
    );
    if (subs[0]?.status === 'suspended') {
      return NextResponse.json({ status: 'ok', message: genericSuccessMessage });
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const expiresAt = new Date(Date.now() + RESET_TTL_MS);

    if (DB_TYPE === 'postgres') {
      await pool.query(
        'UPDATE password_reset_tokens SET used_at = NOW() WHERE user_id = $1 AND used_at IS NULL',
        [user.id]
      );
      await pool.query(
        'INSERT INTO password_reset_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, $3)',
        [user.id, tokenHash, expiresAt]
      );
    } else {
      await queryDB(
        'UPDATE password_reset_tokens SET used_at = $1 WHERE user_id = $2 AND used_at IS NULL',
        [new Date().toISOString(), user.id]
      );
      await queryDB(
        'INSERT INTO password_reset_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, $3)',
        [user.id, tokenHash, expiresAt.toISOString()]
      );
    }

    const originHeader = request.headers.get('origin');
    const baseUrl = originHeader && originHeader.startsWith('http') ? originHeader : SITE_URL;
    const resetUrl = `${baseUrl.replace(/\/$/, '')}/reset-password?token=${rawToken}`;

    const mailResult = await sendPasswordResetEmail({
      toEmail: user.email,
      userName: user.name,
      resetUrl,
    });

    if (!mailResult.ok) {
      console.error('[forgot-password] Mail dispatch failed:', mailResult.error);
      return NextResponse.json(
        {
          error: 'Mail Delivery Failed',
          message: '재설정 메일 발송 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.',
        },
        { status: 502 }
      );
    }

    return NextResponse.json({ status: 'ok', message: genericSuccessMessage });
  } catch (error) {
    return NextResponse.json(
      { error: 'Internal Server Error', message: (error as Error).message },
      { status: 500 }
    );
  }
}
