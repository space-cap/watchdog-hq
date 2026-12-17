import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import bcrypt from 'bcryptjs';
import { authOptions } from '@/lib/auth';
import { DB_TYPE, pool, queryDB } from '@/lib/db';
import { getLivePlanPolicy } from '@/lib/plan-policy-server';

async function getAuthenticatedUserId(): Promise<string | null> {
  const session = await getServerSession(authOptions);
  if (!session?.user || !(session.user as any).id) {
    return null;
  }
  return String((session.user as any).id);
}

export async function GET() {
  const userId = await getAuthenticatedUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized', message: '로그인이 필요합니다.' }, { status: 401 });
  }

  try {
    if (DB_TYPE === 'postgres') {
      const [userRes, subRes, targetCountRes] = await Promise.all([
        pool.query<{
          id: string;
          email: string;
          name: string | null;
          password_hash: string | null;
          auth_provider: string | null;
          role: string;
          created_at: string;
        }>('SELECT id, email, name, password_hash, auth_provider, role, created_at FROM users WHERE id = $1', [userId]),
        pool.query<{ plan_tier: string; status: string; updated_at: string }>(
          'SELECT plan_tier, status, updated_at FROM subscriptions WHERE user_id = $1 LIMIT 1',
          [userId]
        ),
        pool.query<{ count: string }>(
          'SELECT COUNT(*)::text AS count FROM health_targets WHERE user_id = $1 AND is_active = true',
          [userId]
        ),
      ]);

      const user = userRes.rows[0];
      if (!user) {
        return NextResponse.json({ error: 'Not Found', message: '사용자를 찾을 수 없습니다.' }, { status: 404 });
      }

      const planTier = subRes.rows[0]?.plan_tier || 'Free';
      const policy = await getLivePlanPolicy(planTier, false);

      return NextResponse.json({
        id: user.id,
        email: user.email,
        name: user.name || user.email.split('@')[0],
        hasPassword: Boolean(user.password_hash),
        authProvider: user.auth_provider || (user.password_hash ? 'credentials' : 'oauth'),
        role: user.role || 'user',
        createdAt: user.created_at,
        planTier: policy.planName,
        subscriptionStatus: subRes.rows[0]?.status || 'active',
        targetCount: Number(targetCountRes.rows[0]?.count || 0),
        maxTargets: policy.maxTargets,
        minIntervalSeconds: policy.minIntervalSeconds,
      });
    }

    const users = await queryDB<any>('SELECT id, email, name, password_hash, auth_provider, role, created_at FROM users WHERE id = $1', [
      userId,
    ]);
    const user = users[0];
    if (!user) {
      return NextResponse.json({ error: 'Not Found', message: '사용자를 찾을 수 없습니다.' }, { status: 404 });
    }
    const subs = await queryDB<any>('SELECT plan_tier, status FROM subscriptions WHERE user_id = $1 LIMIT 1', [
      userId,
    ]);
    const targets = await queryDB<{ count: number }>(
      'SELECT COUNT(*) as count FROM health_targets WHERE user_id = $1 AND is_active = $2',
      [userId, true]
    );
    const planTier = subs[0]?.plan_tier || 'Free';
    const policy = await getLivePlanPolicy(planTier, false);

    return NextResponse.json({
      id: user.id,
      email: user.email,
      name: user.name || user.email.split('@')[0],
      hasPassword: Boolean(user.password_hash),
      authProvider: user.auth_provider || (user.password_hash ? 'credentials' : 'oauth'),
      role: user.role || 'user',
      createdAt: user.created_at,
      planTier: policy.planName,
      subscriptionStatus: subs[0]?.status || 'active',
      targetCount: Number(targets[0]?.count || 0),
      maxTargets: policy.maxTargets,
      minIntervalSeconds: policy.minIntervalSeconds,
    });
  } catch (error) {
    return NextResponse.json(
      { error: 'Internal Server Error', message: (error as Error).message },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  const userId = await getAuthenticatedUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized', message: '로그인이 필요합니다.' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const action = body?.action;

    if (action === 'password') {
      const currentPassword = typeof body?.currentPassword === 'string' ? body.currentPassword : '';
      const newPassword = typeof body?.newPassword === 'string' ? body.newPassword : '';

      if (!currentPassword || !newPassword) {
        return NextResponse.json(
          { error: 'Bad Request', message: '현재 비밀번호와 새 비밀번호를 모두 입력해 주세요.' },
          { status: 400 }
        );
      }
      if (newPassword.length < 6) {
        return NextResponse.json(
          { error: 'Bad Request', message: '새 비밀번호는 최소 6자리 이상이어야 합니다.' },
          { status: 400 }
        );
      }

      const users = await queryDB<{ password_hash: string | null }>(
        'SELECT password_hash FROM users WHERE id = $1',
        [userId]
      );
      const user = users[0];
      if (!user) {
        return NextResponse.json({ error: 'Not Found' }, { status: 404 });
      }
      if (!user.password_hash) {
        return NextResponse.json(
          { error: 'Bad Request', message: '소셜 로그인(OAuth) 계정은 비밀번호를 변경할 수 없습니다.' },
          { status: 400 }
        );
      }

      const isMatch = await bcrypt.compare(currentPassword, user.password_hash);
      if (!isMatch) {
        return NextResponse.json(
          { error: 'Forbidden', message: '현재 비밀번호가 일치하지 않습니다.' },
          { status: 403 }
        );
      }

      const newHash = await bcrypt.hash(newPassword, 10);
      await queryDB('UPDATE users SET password_hash = $1 WHERE id = $2', [newHash, userId]);
      return NextResponse.json({ status: 'updated', message: '비밀번호가 변경되었습니다.' });
    }

    const name = typeof body?.name === 'string' ? body.name.trim() : '';
    if (!name || name.length > 50) {
      return NextResponse.json(
        { error: 'Bad Request', message: '닉네임은 1자 이상 50자 이하로 입력해 주세요.' },
        { status: 400 }
      );
    }

    await queryDB('UPDATE users SET name = $1 WHERE id = $2', [name, userId]);
    return NextResponse.json({ status: 'updated', name });
  } catch (error) {
    return NextResponse.json(
      { error: 'Internal Server Error', message: (error as Error).message },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  const userId = await getAuthenticatedUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized', message: '로그인이 필요합니다.' }, { status: 401 });
  }

  try {
    const body = await request.json().catch(() => ({}));
    const users = await queryDB<{ password_hash: string | null }>(
      'SELECT password_hash FROM users WHERE id = $1',
      [userId]
    );
    const user = users[0];
    if (!user) {
      return NextResponse.json({ error: 'Not Found', message: '사용자를 찾을 수 없습니다.' }, { status: 404 });
    }

    if (user.password_hash) {
      const password = typeof body?.password === 'string' ? body.password : '';
      if (!password) {
        return NextResponse.json(
          { error: 'Bad Request', message: '회원 탈퇴를 위해 현재 비밀번호를 입력해 주세요.' },
          { status: 400 }
        );
      }
      const isMatch = await bcrypt.compare(password, user.password_hash);
      if (!isMatch) {
        return NextResponse.json(
          { error: 'Forbidden', message: '비밀번호가 일치하지 않습니다.' },
          { status: 403 }
        );
      }
    } else if (body?.confirmText !== '회원탈퇴') {
      return NextResponse.json(
        { error: 'Bad Request', message: '확인 문구 "회원탈퇴"를 정확히 입력해 주세요.' },
        { status: 400 }
      );
    }

    if (DB_TYPE === 'postgres') {
      await pool.query('DELETE FROM users WHERE id = $1', [userId]);
    } else {
      const userTargets = await queryDB<{ id: number }>(
        'SELECT id FROM health_targets WHERE user_id = $1',
        [userId]
      );
      for (const t of userTargets) {
        await queryDB('DELETE FROM health_logs WHERE target_id = $1', [t.id]);
        await queryDB('DELETE FROM health_hourly_stats WHERE target_id = $1', [t.id]);
      }
      await queryDB('DELETE FROM alert_logs WHERE user_id = $1', [userId]);
      await queryDB('DELETE FROM alert_channels WHERE user_id = $1', [userId]);
      await queryDB('DELETE FROM health_targets WHERE user_id = $1', [userId]);
      await queryDB('DELETE FROM subscriptions WHERE user_id = $1', [userId]);
      await queryDB('DELETE FROM users WHERE id = $1', [userId]);
    }

    return NextResponse.json({ status: 'deleted' });
  } catch (error) {
    return NextResponse.json(
      { error: 'Internal Server Error', message: (error as Error).message },
      { status: 500 }
    );
  }
}
