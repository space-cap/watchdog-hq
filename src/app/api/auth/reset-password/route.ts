import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { NextRequest, NextResponse } from 'next/server';
import { DB_TYPE, pool, queryDB } from '@/lib/db';
import { checkAuthRateLimit, extractClientIp } from '@/lib/rate-limit';

export async function POST(request: NextRequest) {
  try {
    const clientIp = extractClientIp(request);
    const rate = await checkAuthRateLimit('reset', clientIp, 10, 15 * 60);
    if (!rate.allowed) {
      const waitMin = Math.max(1, Math.ceil(rate.retryAfterSec / 60));
      return NextResponse.json(
        {
          error: 'Too Many Requests',
          message: `시도 횟수가 너무 많습니다. 약 ${waitMin}분 후에 다시 시도해 주세요.`,
        },
        {
          status: 429,
          headers: { 'Retry-After': String(rate.retryAfterSec) },
        }
      );
    }

    const body = await request.json();
    const token = typeof body?.token === 'string' ? body.token.trim() : '';
    const newPassword = typeof body?.newPassword === 'string' ? body.newPassword : '';

    if (!/^[a-f0-9]{64}$/i.test(token)) {
      return NextResponse.json(
        { error: 'Bad Request', message: '유효하지 않거나 만료된 비밀번호 재설정 링크입니다.' },
        { status: 400 }
      );
    }

    if (newPassword.length < 6 || newPassword.length > 100) {
      return NextResponse.json(
        { error: 'Bad Request', message: '새 비밀번호는 6자리 이상 100자리 이하이어야 합니다.' },
        { status: 400 }
      );
    }

    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

    if (DB_TYPE === 'postgres') {
      const consumed = await pool.query<{ user_id: string }>(
        `UPDATE password_reset_tokens
         SET used_at = NOW()
         WHERE token_hash = $1
           AND used_at IS NULL
           AND expires_at > NOW()
         RETURNING user_id`,
        [tokenHash]
      );

      if (consumed.rowCount === 0) {
        return NextResponse.json(
          {
            error: 'Bad Request',
            message: '만료되었거나 이미 사용된 재설정 링크입니다. 다시 요청해 주세요.',
          },
          { status: 400 }
        );
      }

      const userId = consumed.rows[0].user_id;
      const newHash = await bcrypt.hash(newPassword, 10);
      await pool.query('UPDATE users SET password_hash = $1 WHERE id = $2', [newHash, userId]);

      return NextResponse.json({
        status: 'updated',
        message: '비밀번호가 성공적으로 변경되었습니다. 새 비밀번호로 로그인해 주세요.',
      });
    }

    // SQLite fallback
    const rows = await queryDB<{ id: number; user_id: number; expires_at: string; used_at: string | null }>(
      'SELECT id, user_id, expires_at, used_at FROM password_reset_tokens WHERE token_hash = $1 LIMIT 1',
      [tokenHash]
    );
    const row = rows[0];
    if (!row || row.used_at || new Date(row.expires_at).getTime() <= Date.now()) {
      return NextResponse.json(
        {
          error: 'Bad Request',
          message: '만료되었거나 이미 사용된 재설정 링크입니다. 다시 요청해 주세요.',
        },
        { status: 400 }
      );
    }

    await queryDB('UPDATE password_reset_tokens SET used_at = $1 WHERE id = $2', [
      new Date().toISOString(),
      row.id,
    ]);
    const newHash = await bcrypt.hash(newPassword, 10);
    await queryDB('UPDATE users SET password_hash = $1 WHERE id = $2', [newHash, row.user_id]);

    return NextResponse.json({
      status: 'updated',
      message: '비밀번호가 성공적으로 변경되었습니다. 새 비밀번호로 로그인해 주세요.',
    });
  } catch (error) {
    return NextResponse.json(
      { error: 'Internal Server Error', message: (error as Error).message },
      { status: 500 }
    );
  }
}
