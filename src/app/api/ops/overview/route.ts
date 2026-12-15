import { NextRequest, NextResponse } from 'next/server';
import { DB_TYPE, pool, queryDB } from '@/lib/db';
import { requireOpsAdmin } from '@/lib/ops-auth';

export async function GET(request: NextRequest) {
  const admin = await requireOpsAdmin(request);
  if (!admin) {
    return NextResponse.json({ error: 'Not Found' }, { status: 404 });
  }

  try {
    if (DB_TYPE === 'postgres') {
      const [usersRes, targetsRes, hourlyRes, checkerRes] = await Promise.all([
        pool.query<{ plan_tier: string; cnt: string }>(`
          SELECT COALESCE(s.plan_tier, 'Free') AS plan_tier, COUNT(*)::text AS cnt
          FROM users u
          LEFT JOIN subscriptions s ON s.user_id = u.id
          GROUP BY COALESCE(s.plan_tier, 'Free')
        `),
        pool.query<{
          is_active: boolean;
          is_success: boolean | null;
        }>(`
          SELECT t.is_active, latest.is_success
          FROM health_targets t
          LEFT JOIN LATERAL (
            SELECT is_success
            FROM health_logs
            WHERE target_id = t.id
            ORDER BY timestamp DESC
            LIMIT 1
          ) latest ON true
        `),
        pool.query<{
          total_checks: string;
          success_checks: string;
          sum_latency_ms: string;
        }>(`
          SELECT
            COALESCE(SUM(total_checks), 0)::text AS total_checks,
            COALESCE(SUM(success_checks), 0)::text AS success_checks,
            COALESCE(SUM(sum_latency_ms), 0)::text AS sum_latency_ms
          FROM health_hourly_stats
          WHERE bucket_hour >= NOW() - INTERVAL '24 hours'
        `),
        pool.query<{ last_report_at: string | null }>(`
          SELECT MAX(timestamp) AS last_report_at FROM health_logs
        `),
      ]);

      const planCounts: Record<string, number> = { Free: 0, Starter: 0, Business: 0 };
      let totalUsers = 0;
      for (const row of usersRes.rows) {
        const count = Number(row.cnt);
        totalUsers += count;
        const tier = row.plan_tier;
        planCounts[tier] = (planCounts[tier] || 0) + count;
      }

      let activeTargets = 0;
      let pausedTargets = 0;
      let onlineTargets = 0;
      let offlineTargets = 0;
      let pendingTargets = 0;

      for (const t of targetsRes.rows) {
        if (t.is_active) activeTargets += 1;
        else pausedTargets += 1;

        if (t.is_success === true) onlineTargets += 1;
        else if (t.is_success === false) offlineTargets += 1;
        else pendingTargets += 1;
      }

      const hRow = hourlyRes.rows[0] || {
        total_checks: '0',
        success_checks: '0',
        sum_latency_ms: '0',
      };
      const checks24h = Number(hRow.total_checks);
      const success24h = Number(hRow.success_checks);
      const sumLatency24h = Number(hRow.sum_latency_ms);

      const lastReportAt = checkerRes.rows[0]?.last_report_at || null;
      const secondsSinceLastReport = lastReportAt
        ? Math.max(0, Math.floor((Date.now() - new Date(lastReportAt).getTime()) / 1000))
        : null;

      return NextResponse.json({
        users: {
          total: totalUsers,
          plans: planCounts,
        },
        targets: {
          total: targetsRes.rows.length,
          active: activeTargets,
          paused: pausedTargets,
          online: onlineTargets,
          offline: offlineTargets,
          pending: pendingTargets,
        },
        telemetry24h: {
          totalChecks: checks24h,
          uptimePercent: checks24h > 0 ? Number(((success24h / checks24h) * 100).toFixed(2)) : 100,
          avgLatencyMs: checks24h > 0 ? Math.round(sumLatency24h / checks24h) : 0,
        },
        checker: {
          lastReportAt,
          secondsSinceLastReport,
          healthy: secondsSinceLastReport !== null && secondsSinceLastReport <= 120,
        },
      });
    }

    // SQLite fallback
    const users = await queryDB<{ plan_tier: string }>('SELECT plan_tier FROM users');
    const targets = await queryDB<{ is_active: boolean }>('SELECT is_active FROM health_targets');
    return NextResponse.json({
      users: { total: users.length, plans: { Free: users.length } },
      targets: {
        total: targets.length,
        active: targets.filter((t) => t.is_active).length,
        paused: targets.filter((t) => !t.is_active).length,
        online: 0,
        offline: 0,
        pending: targets.length,
      },
      telemetry24h: { totalChecks: 0, uptimePercent: 100, avgLatencyMs: 0 },
      checker: { lastReportAt: null, secondsSinceLastReport: null, healthy: false },
    });
  } catch (error) {
    return NextResponse.json(
      { error: 'Internal Server Error', message: (error as Error).message },
      { status: 500 }
    );
  }
}
