import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { DB_TYPE, memoryStore, pool, queryDB } from '@/lib/db';
import { getLivePlanPolicy, getUserSubscriptionState } from '@/lib/plan-policy-server';

const AUTH_TOKEN = process.env.AUTH_TOKEN || 'watchdog-secret-token';

async function getAuthSession(request: NextRequest) {
  // 1. NextAuth user session check
  const session = await getServerSession(authOptions);
  if (session?.user) {
    const userId = (session.user as any).id || null;
    const subState = userId
      ? await getUserSubscriptionState(String(userId))
      : { planTier: (session.user as any).planTier || 'Free', status: 'active' };
    return {
      isAuthenticated: true,
      userId,
      planTier: subState.planTier,
      isSuspended: subState.status === 'suspended',
      isAdmin: false,
    };
  }

  // 2. Admin master token check
  const cookie = request.cookies.get('session_token');
  if (cookie && cookie.value === AUTH_TOKEN) {
    return { isAuthenticated: true, userId: null, planTier: 'Pro', isSuspended: false, isAdmin: true };
  }
  const tokenParam = request.nextUrl.searchParams.get('token');
  if (tokenParam === AUTH_TOKEN) {
    return { isAuthenticated: true, userId: null, planTier: 'Pro', isSuspended: false, isAdmin: true };
  }

  return { isAuthenticated: false, userId: null, planTier: 'Free', isSuspended: false, isAdmin: false };
}

function isValidHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export async function POST(request: NextRequest) {
  const auth = await getAuthSession(request);

  if (!auth.isAuthenticated) {
    return NextResponse.json(
      { error: 'Unauthorized', message: '로그인이 필요합니다. 먼저 로그인하거나 가입해 주세요.' },
      { status: 401 }
    );
  }
  if (auth.isSuspended) {
    return NextResponse.json(
      { error: 'Forbidden', message: '이용이 정지된 계정입니다. 관리자에게 문의해 주세요.' },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const name = typeof body?.name === 'string' ? body.name.trim() : '';
    const url = typeof body?.url === 'string' ? body.url.trim() : '';

    if (!name || !url || !isValidHttpUrl(url)) {
      return NextResponse.json(
        { error: 'Bad Request', message: '올바른 서비스 명칭과 HTTP/HTTPS URL을 입력해 주세요.' },
        { status: 400 }
      );
    }

    const policy = await getLivePlanPolicy(auth.planTier, auth.isAdmin);
    const interval = parseInt(body.interval_seconds) || policy.defaultIntervalSeconds;
    const timeout = Math.min(30, Math.max(1, parseInt(body.timeout_seconds) || 2));
    const parsedThreshold = parseInt(body.fail_threshold);
    const failThreshold = Number.isFinite(parsedThreshold)
      ? Math.min(5, Math.max(1, parsedThreshold))
      : 2;

    if (interval < policy.minIntervalSeconds) {
      return NextResponse.json(
        {
          error: 'Forbidden',
          message: `${policy.planName} 플랜의 최소 점검 주기는 ${policy.minIntervalSeconds}초입니다. 더 짧은 주기를 원하시면 플랜을 업그레이드해 주세요.`,
        },
        { status: 403 }
      );
    }

    // Check Plan target count limits if not admin
    if (!auth.isAdmin && auth.userId) {
      const existingTargets = await queryDB<any>(
        'SELECT COUNT(*) as count FROM health_targets WHERE user_id = $1 AND is_active = $2',
        [auth.userId, true]
      );
      const currentCount = existingTargets && existingTargets[0] ? parseInt(existingTargets[0].count) : 0;

      if (currentCount >= policy.maxTargets) {
        return NextResponse.json(
          {
            error: 'Forbidden',
            message: `${policy.planName} 플랜의 최대 타겟 등록 한도(${policy.maxTargets}개)를 초과했습니다. 플랜을 업그레이드해 주세요.`,
          },
          { status: 403 }
        );
      }
    }

    try {
      const rows = await queryDB<any>(
        `INSERT INTO health_targets (user_id, name, url, interval_seconds, timeout_seconds, fail_threshold, is_active)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING id`,
        [auth.userId, name, url, interval, timeout, failThreshold, true]
      );
      if (rows && rows[0]) {
        memoryStore.addTarget(name, url, interval, timeout, failThreshold);
        return NextResponse.json({ status: 'created', id: rows[0].id }, { status: 201 });
      }
    } catch {
      // Memory Store Fallback
    }

    const created = memoryStore.addTarget(name, url, interval, timeout, failThreshold);
    return NextResponse.json({ status: 'created', id: created.id }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: 'Internal Server Error', message: (error as Error).message },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  const auth = await getAuthSession(request);

  if (!auth.isAuthenticated) {
    return NextResponse.json(
      { error: 'Unauthorized', message: '로그인이 필요합니다.' },
      { status: 401 }
    );
  }
  if (auth.isSuspended) {
    return NextResponse.json(
      { error: 'Forbidden', message: '이용이 정지된 계정입니다. 관리자에게 문의해 주세요.' },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const targetId = Number(body?.id);
    const name = typeof body?.name === 'string' ? body.name.trim() : '';
    const url = typeof body?.url === 'string' ? body.url.trim() : '';

    if (!Number.isFinite(targetId) || !name || !url || !isValidHttpUrl(url)) {
      return NextResponse.json(
        { error: 'Bad Request', message: '유효한 타겟 ID, 서비스 명칭, HTTP/HTTPS URL이 필요합니다.' },
        { status: 400 }
      );
    }

    const policy = await getLivePlanPolicy(auth.planTier, auth.isAdmin);
    const interval = parseInt(body.interval_seconds) || policy.defaultIntervalSeconds;
    const timeout = Math.min(30, Math.max(1, parseInt(body.timeout_seconds) || 2));
    const parsedThreshold = parseInt(body.fail_threshold);
    const failThreshold = Number.isFinite(parsedThreshold)
      ? Math.min(5, Math.max(1, parsedThreshold))
      : undefined;

    if (DB_TYPE === 'postgres') {
      const existingRes =
        !auth.isAdmin && auth.userId
          ? await pool.query<{ interval_seconds: number }>(
              'SELECT interval_seconds FROM health_targets WHERE id = $1 AND user_id = $2',
              [targetId, auth.userId]
            )
          : await pool.query<{ interval_seconds: number }>(
              'SELECT interval_seconds FROM health_targets WHERE id = $1',
              [targetId]
            );

      if (existingRes.rowCount === 0) {
        return NextResponse.json(
          { error: 'Not Found', message: '수정할 감시 대상을 찾을 수 없습니다.' },
          { status: 404 }
        );
      }

      const prevInterval = existingRes.rows[0].interval_seconds;
      // Preserve grandfathered legacy intervals if unchanged; enforce policy on interval changes
      if (interval < policy.minIntervalSeconds && interval !== prevInterval) {
        return NextResponse.json(
          {
            error: 'Forbidden',
            message: `${policy.planName} 플랜의 최소 점검 주기는 ${policy.minIntervalSeconds}초입니다. 더 짧은 주기를 원하시면 플랜을 업그레이드해 주세요.`,
          },
          { status: 403 }
        );
      }

      await pool.query(
        `UPDATE health_targets
         SET name = $1,
             url = $2,
             interval_seconds = $3,
             timeout_seconds = $4,
             fail_threshold = COALESCE($5, fail_threshold)
         WHERE id = $6`,
        [name, url, interval, timeout, failThreshold ?? null, targetId]
      );
      memoryStore.updateTarget(targetId, name, url, interval, timeout, failThreshold);
      return NextResponse.json({ status: 'updated', id: targetId });
    }

    // SQLite fallback
    const existing =
      !auth.isAdmin && auth.userId
        ? await queryDB<{ interval_seconds: number }>(
            'SELECT interval_seconds FROM health_targets WHERE id = $1 AND user_id = $2',
            [targetId, auth.userId]
          )
        : await queryDB<{ interval_seconds: number }>(
            'SELECT interval_seconds FROM health_targets WHERE id = $1',
            [targetId]
          );

    if (!existing || existing.length === 0) {
      return NextResponse.json(
        { error: 'Not Found', message: '수정할 감시 대상을 찾을 수 없습니다.' },
        { status: 404 }
      );
    }

    if (interval < policy.minIntervalSeconds && interval !== existing[0].interval_seconds) {
      return NextResponse.json(
        {
          error: 'Forbidden',
          message: `${policy.planName} 플랜의 최소 점검 주기는 ${policy.minIntervalSeconds}초입니다.`,
        },
        { status: 403 }
      );
    }

    await queryDB(
      `UPDATE health_targets
       SET name = $1,
           url = $2,
           interval_seconds = $3,
           timeout_seconds = $4,
           fail_threshold = COALESCE($5, fail_threshold)
       WHERE id = $6`,
      [name, url, interval, timeout, failThreshold ?? null, targetId]
    );
    memoryStore.updateTarget(targetId, name, url, interval, timeout, failThreshold);
    return NextResponse.json({ status: 'updated', id: targetId });
  } catch (error) {
    return NextResponse.json(
      { error: 'Internal Server Error', message: (error as Error).message },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await getAuthSession(request);

  if (!auth.isAuthenticated) {
    return NextResponse.json(
      { error: 'Unauthorized', message: '로그인이 필요합니다.' },
      { status: 401 }
    );
  }
  if (auth.isSuspended) {
    return NextResponse.json(
      { error: 'Forbidden', message: '이용이 정지된 계정입니다. 관리자에게 문의해 주세요.' },
      { status: 403 }
    );
  }

  const idStr = request.nextUrl.searchParams.get('id');
  if (!idStr) {
    return NextResponse.json(
      { error: 'Bad Request', message: 'id 쿼리 인자가 필요합니다.' },
      { status: 400 }
    );
  }

  const id = parseInt(idStr);

  try {
    if (!auth.isAdmin && auth.userId) {
      await queryDB('DELETE FROM health_targets WHERE id = $1 AND user_id = $2', [
        id,
        auth.userId,
      ]);
    } else {
      await queryDB('DELETE FROM health_targets WHERE id = $1', [id]);
    }
    memoryStore.deleteTarget(id);
    return NextResponse.json({ status: 'deleted', id });
  } catch {
    memoryStore.deleteTarget(id);
    return NextResponse.json({ status: 'deleted', id });
  }
}
