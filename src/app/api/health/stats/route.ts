import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { DB_TYPE, pool, queryDB } from '@/lib/db';

const AUTH_TOKEN = process.env.AUTH_TOKEN || 'watchdog-secret-token';

async function getAuthContext(request: NextRequest) {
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
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const targetIdParam = request.nextUrl.searchParams.get('target_id');
  const hoursParam = parseInt(request.nextUrl.searchParams.get('hours') || '24', 10);
  const hours = Math.min(2160, Math.max(1, Number.isNaN(hoursParam) ? 24 : hoursParam));

  if (!targetIdParam) {
    return NextResponse.json(
      { error: 'Bad Request', message: 'target_id query parameter is required' },
      { status: 400 }
    );
  }

  const targetId = Number(targetIdParam);
  if (!Number.isFinite(targetId)) {
    return NextResponse.json({ error: 'Bad Request', message: 'Invalid target_id' }, { status: 400 });
  }

  // Ownership check for non-admin users
  const ownerCheck = auth.isAdmin
    ? await queryDB<any>(
        'SELECT id, name, url, interval_seconds, COALESCE(fail_threshold, 2) AS fail_threshold FROM health_targets WHERE id = $1',
        [targetId]
      )
    : await queryDB<any>(
        'SELECT id, name, url, interval_seconds, COALESCE(fail_threshold, 2) AS fail_threshold FROM health_targets WHERE id = $1 AND user_id = $2',
        [targetId, auth.userId]
      );

  if (!ownerCheck || ownerCheck.length === 0) {
    return NextResponse.json({ error: 'Not Found' }, { status: 404 });
  }

  const since = new Date(Date.now() - hours * 3600 * 1000);

  const [rows, recentLogs] = await Promise.all([
    DB_TYPE === 'postgres'
      ? (
          await pool.query<{
            bucket_hour: string;
            total_checks: number;
            success_checks: number;
            sum_latency_ms: string | number;
            max_latency_ms: number;
          }>(
            `SELECT bucket_hour, total_checks, success_checks, sum_latency_ms, max_latency_ms
             FROM health_hourly_stats
             WHERE target_id = $1 AND bucket_hour >= $2
             ORDER BY bucket_hour ASC`,
            [targetId, since]
          )
        ).rows
      : queryDB<any>(
          `SELECT bucket_hour, total_checks, success_checks, sum_latency_ms, max_latency_ms
           FROM health_hourly_stats
           WHERE target_id = $1 AND bucket_hour >= $2
           ORDER BY bucket_hour ASC`,
          [targetId, since.toISOString()]
        ),
    queryDB<{
      status_code: number | null;
      latency_ms: number;
      is_success: boolean;
      error_message: string | null;
      timestamp: string;
    }>(
      `SELECT status_code, latency_ms, is_success, error_message, timestamp
       FROM health_logs
       WHERE target_id = $1
       ORDER BY timestamp DESC
       LIMIT 10`,
      [targetId]
    ),
  ]);

  let totalChecks = 0;
  let successChecks = 0;
  let sumLatencyMs = 0;
  let maxLatencyMs = 0;

  const buckets = rows.map((r) => {
    const total = Number(r.total_checks);
    const success = Number(r.success_checks);
    const sumLat = Number(r.sum_latency_ms);
    const maxLat = Number(r.max_latency_ms);

    totalChecks += total;
    successChecks += success;
    sumLatencyMs += sumLat;
    if (maxLat > maxLatencyMs) maxLatencyMs = maxLat;

    return {
      bucket_hour: r.bucket_hour,
      total_checks: total,
      success_checks: success,
      uptime_percent: total > 0 ? Number(((success / total) * 100).toFixed(2)) : 100,
      avg_latency_ms: total > 0 ? Math.round(sumLat / total) : 0,
      max_latency_ms: maxLat,
    };
  });

  return NextResponse.json({
    target_id: targetId,
    hours,
    target: ownerCheck[0],
    summary: {
      total_checks: totalChecks,
      success_checks: successChecks,
      uptime_percent:
        totalChecks > 0 ? Number(((successChecks / totalChecks) * 100).toFixed(2)) : 100,
      avg_latency_ms: totalChecks > 0 ? Math.round(sumLatencyMs / totalChecks) : 0,
      max_latency_ms: maxLatencyMs,
    },
    buckets,
    recent_logs: recentLogs || [],
  });
}
