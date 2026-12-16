import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { DB_TYPE, pool, queryDB } from '@/lib/db';
import { memoryStoreAlertLogs } from '@/lib/notifier';

const AUTH_TOKEN = process.env.AUTH_TOKEN || 'watchdog-secret-token';

async function getAuthContext(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (session?.user && (session.user as any).id) {
    return {
      isAuthorized: true,
      isAdmin: false,
      userId: String((session.user as any).id),
    };
  }

  const cookie = request.cookies.get('session_token');
  if (cookie && cookie.value === AUTH_TOKEN) {
    return { isAuthorized: true, isAdmin: true, userId: null };
  }

  const tokenParam = request.nextUrl.searchParams.get('token');
  if (tokenParam === AUTH_TOKEN) {
    return { isAuthorized: true, isAdmin: true, userId: null };
  }

  return { isAuthorized: false, isAdmin: false, userId: null };
}

export async function GET(request: NextRequest) {
  const auth = await getAuthContext(request);
  if (!auth.isAuthorized) {
    return NextResponse.json(
      { error: 'Unauthorized', message: '로그인이 필요합니다.' },
      { status: 401 }
    );
  }

  const limitParam = parseInt(request.nextUrl.searchParams.get('limit') || '50', 10);
  const limit = Math.min(100, Math.max(1, Number.isNaN(limitParam) ? 50 : limitParam));
  const targetIdParam = request.nextUrl.searchParams.get('target_id');
  const targetId = targetIdParam ? Number(targetIdParam) : null;

  try {
    if (DB_TYPE === 'postgres') {
      const conditions: string[] = [];
      const params: any[] = [];

      if (!auth.isAdmin && auth.userId) {
        params.push(auth.userId);
        conditions.push(`l.user_id = $${params.length}`);
      }
      if (targetId && Number.isFinite(targetId)) {
        params.push(targetId);
        conditions.push(`l.target_id = $${params.length}`);
      }

      params.push(limit);
      const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
      const res = await pool.query(
        `SELECT l.id, l.target_id, COALESCE(t.name, '삭제된 대상') AS target_name,
                l.channel_type, l.destination, l.event_type, l.is_success,
                l.error_message, l.sent_at
         FROM alert_logs l
         LEFT JOIN health_targets t ON t.id = l.target_id
         ${whereSql}
         ORDER BY l.sent_at DESC
         LIMIT $${params.length}`,
        params
      );
      return NextResponse.json(res.rows);
    }

    const conditions: string[] = [];
    const params: any[] = [];
    if (!auth.isAdmin && auth.userId) {
      params.push(auth.userId);
      conditions.push(`l.user_id = $${params.length}`);
    }
    if (targetId && Number.isFinite(targetId)) {
      params.push(targetId);
      conditions.push(`l.target_id = $${params.length}`);
    }
    params.push(limit);
    const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const rows = await queryDB<any>(
      `SELECT l.id, l.target_id, COALESCE(t.name, '삭제된 대상') AS target_name,
              l.channel_type, l.destination, l.event_type, l.is_success,
              l.error_message, l.sent_at
       FROM alert_logs l
       LEFT JOIN health_targets t ON t.id = l.target_id
       ${whereSql}
       ORDER BY l.sent_at DESC
       LIMIT $${params.length}`,
      params
    );
    return NextResponse.json(rows || []);
  } catch {
    return NextResponse.json(memoryStoreAlertLogs.slice(0, limit));
  }
}
