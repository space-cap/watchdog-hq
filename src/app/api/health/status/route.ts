import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { DB_TYPE, memoryStore, pool, queryDB } from '@/lib/db';

const AUTH_TOKEN = process.env.AUTH_TOKEN || 'watchdog-secret-token';

interface AuthContext {
  isAuthorized: boolean;
  isAdmin: boolean;
  userId: string | null;
}

interface LogSummary {
  status_code: number | null;
  latency_ms: number;
  is_success: boolean;
  error_message: string | null;
  timestamp: string;
}

function formatTargetStatus(
  target: {
    id: any;
    name: string;
    url: string;
    interval_seconds: number;
    timeout_seconds?: number;
    fail_threshold?: number;
    consecutive_failures?: number;
  },
  logs: LogSummary[]
) {
  const latest = logs[0];
  const history = logs.map((l) => (l.is_success ? 1 : 0)).reverse();

  let status = 'PENDING';
  if (latest) {
    status = latest.is_success ? 'ONLINE' : 'OFFLINE';
  }

  return {
    id: target.id,
    name: target.name,
    url: target.url,
    interval_seconds: target.interval_seconds,
    timeout_seconds: target.timeout_seconds ?? 2,
    fail_threshold: target.fail_threshold ?? 2,
    consecutive_failures: target.consecutive_failures ?? 0,
    status,
    last_check: latest ? latest.timestamp : null,
    last_latency_ms: latest ? latest.latency_ms : 0,
    last_status_code: latest ? latest.status_code || 0 : 0,
    error_message: latest ? latest.error_message || '' : '',
    history,
  };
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
    if (DB_TYPE === 'postgres') {
      if (!auth.isAdmin && !auth.userId) {
        return NextResponse.json([]);
      }

      const whereClause = auth.isAdmin
        ? 'WHERE t.is_active = $1'
        : 'WHERE t.is_active = $1 AND t.user_id = $2';
      const params: any[] = auth.isAdmin ? [true] : [true, auth.userId];

      const res = await pool.query<{
        id: string;
        name: string;
        url: string;
        interval_seconds: number;
        timeout_seconds: number;
        fail_threshold: number;
        consecutive_failures: number;
        logs: LogSummary[] | null;
      }>(
        `SELECT
           t.id,
           t.name,
           t.url,
           t.interval_seconds,
           t.timeout_seconds,
           COALESCE(t.fail_threshold, 2) AS fail_threshold,
           COALESCE(t.consecutive_failures, 0) AS consecutive_failures,
           recent.logs
         FROM health_targets t
         LEFT JOIN LATERAL (
           SELECT json_agg(
             json_build_object(
               'status_code', l.status_code,
               'latency_ms', l.latency_ms,
               'is_success', l.is_success,
               'error_message', l.error_message,
               'timestamp', l.timestamp
             )
             ORDER BY l.timestamp DESC
           ) AS logs
           FROM (
             SELECT status_code, latency_ms, is_success, error_message, timestamp
             FROM health_logs
             WHERE target_id = t.id
             ORDER BY timestamp DESC
             LIMIT 20
           ) l
         ) recent ON true
         ${whereClause}
         ORDER BY t.created_at DESC`,
        params
      );

      return NextResponse.json(
        res.rows.map((row) => formatTargetStatus(row, row.logs || []))
      );
    }

    // SQLite development fallback
    const dbTargets = auth.isAdmin
      ? await queryDB<any>(
          `SELECT t.id, t.name, t.url, t.interval_seconds, t.timeout_seconds,
                  COALESCE(t.fail_threshold, 2) AS fail_threshold,
                  COALESCE(t.consecutive_failures, 0) AS consecutive_failures
           FROM health_targets t
           WHERE t.is_active = $1
           ORDER BY t.created_at DESC`,
          [true]
        )
      : auth.userId
        ? await queryDB<any>(
            `SELECT t.id, t.name, t.url, t.interval_seconds, t.timeout_seconds,
                    COALESCE(t.fail_threshold, 2) AS fail_threshold,
                    COALESCE(t.consecutive_failures, 0) AS consecutive_failures
             FROM health_targets t
             WHERE t.is_active = $1 AND t.user_id = $2
             ORDER BY t.created_at DESC`,
            [true, auth.userId]
          )
        : [];

    const statusList = [];
    for (const t of dbTargets) {
      const logs = await queryDB<LogSummary>(
        `SELECT status_code, latency_ms, is_success, error_message, timestamp
         FROM health_logs
         WHERE target_id = $1
         ORDER BY timestamp DESC
         LIMIT 20`,
        [t.id]
      );
      statusList.push(formatTargetStatus(t, logs));
    }

    return NextResponse.json(statusList);
  } catch {
    return NextResponse.json(memoryStore.getStatusList(auth.isAuthorized));
  }
}
