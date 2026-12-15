import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { queryDB, memoryStore } from '@/lib/db';

const AUTH_TOKEN = process.env.AUTH_TOKEN || 'watchdog-secret-token';

interface AuthContext {
  isAuthorized: boolean;
  isAdmin: boolean;
  userId: string | null;
}

async function getAuthContext(request: NextRequest): Promise<AuthContext> {
  const session = await getServerSession(authOptions);
  if (session?.user) {
    return {
      isAuthorized: true,
      isAdmin: false,
      userId: (session.user as any).id || null,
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
    return NextResponse.json([]);
  }

  try {
    const dbTargets = auth.isAdmin
      ? await queryDB<any>(
          `SELECT t.id, t.name, t.url, t.interval_seconds
           FROM health_targets t
           WHERE t.is_active = $1
           ORDER BY t.created_at DESC`,
          [true]
        )
      : auth.userId
        ? await queryDB<any>(
            `SELECT t.id, t.name, t.url, t.interval_seconds
             FROM health_targets t
             WHERE t.is_active = $1 AND t.user_id = $2
             ORDER BY t.created_at DESC`,
            [true, auth.userId]
          )
        : [];

    const statusList: any[] = [];

    for (const t of dbTargets) {
      const logs = await queryDB<any>(
        `SELECT status_code, latency_ms, is_success, error_message, timestamp
         FROM health_logs
         WHERE target_id = $1
         ORDER BY timestamp DESC
         LIMIT 10`,
        [t.id]
      );

      const latest = logs[0];
      const history = logs.map((l: any) => (l.is_success ? 1 : 0)).reverse();

      let status = 'PENDING';
      if (latest) {
        status = latest.is_success ? 'ONLINE' : 'OFFLINE';
      }

      statusList.push({
        id: t.id,
        name: t.name,
        url: t.url,
        interval_seconds: t.interval_seconds,
        status,
        last_check: latest ? latest.timestamp : null,
        last_latency_ms: latest ? latest.latency_ms : 0,
        last_status_code: latest ? (latest.status_code || 0) : 0,
        error_message: latest ? (latest.error_message || '') : '',
        history,
      });
    }

    return NextResponse.json(statusList);
  } catch {
    return NextResponse.json(memoryStore.getStatusList(auth.isAuthorized));
  }
}
