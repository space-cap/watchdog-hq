import { NextRequest, NextResponse } from 'next/server';
import { DB_TYPE, pool, queryDB } from '@/lib/db';
import { requireOpsAdmin } from '@/lib/ops-auth';

export async function GET(request: NextRequest) {
  const admin = await requireOpsAdmin(request);
  if (!admin) {
    return NextResponse.json({ error: 'Not Found' }, { status: 404 });
  }

  const q = (request.nextUrl.searchParams.get('q') || '').trim().toLowerCase();
  const statusFilter = (request.nextUrl.searchParams.get('status') || '').trim().toUpperCase();

  try {
    if (DB_TYPE === 'postgres') {
      const params: any[] = [];
      let whereSql = '';

      if (q) {
        params.push(`%${q}%`);
        whereSql = `WHERE (LOWER(t.name) LIKE $1 OR LOWER(t.url) LIKE $1 OR LOWER(COALESCE(u.email, '')) LIKE $1)`;
      }

      const res = await pool.query<{
        id: string;
        name: string;
        url: string;
        interval_seconds: number;
        timeout_seconds: number;
        is_active: boolean;
        created_at: string;
        owner_email: string | null;
        owner_plan: string;
        is_success: boolean | null;
        last_latency_ms: number | null;
        last_status_code: number | null;
        last_check: string | null;
      }>(
        `SELECT
           t.id,
           t.name,
           t.url,
           t.interval_seconds,
           t.timeout_seconds,
           t.is_active,
           t.created_at,
           u.email AS owner_email,
           COALESCE(s.plan_tier, 'Free') AS owner_plan,
           latest.is_success,
           latest.latency_ms AS last_latency_ms,
           latest.status_code AS last_status_code,
           latest.timestamp AS last_check
         FROM health_targets t
         LEFT JOIN users u ON u.id = t.user_id
         LEFT JOIN subscriptions s ON s.user_id = u.id
         LEFT JOIN LATERAL (
           SELECT is_success, latency_ms, status_code, timestamp
           FROM health_logs
           WHERE target_id = t.id
           ORDER BY timestamp DESC
           LIMIT 1
         ) latest ON true
         ${whereSql}
         ORDER BY t.created_at DESC
         LIMIT 300`,
        params
      );

      const formatted = res.rows
        .map((row) => {
          const status =
            row.is_success === true
              ? 'ONLINE'
              : row.is_success === false
                ? 'OFFLINE'
                : 'PENDING';
          return {
            id: row.id,
            name: row.name,
            url: row.url,
            interval_seconds: row.interval_seconds,
            timeout_seconds: row.timeout_seconds,
            is_active: row.is_active,
            created_at: row.created_at,
            owner_email: row.owner_email || 'System / Admin',
            owner_plan: row.owner_plan,
            status,
            last_latency_ms: row.last_latency_ms ?? 0,
            last_status_code: row.last_status_code ?? 0,
            last_check: row.last_check,
          };
        })
        .filter((item) => {
          if (!statusFilter || statusFilter === 'ALL') return true;
          if (statusFilter === 'PAUSED') return !item.is_active;
          return item.status === statusFilter;
        });

      return NextResponse.json({ targets: formatted });
    }

    const targets = await queryDB<any>('SELECT * FROM health_targets ORDER BY created_at DESC LIMIT 300');
    return NextResponse.json({ targets });
  } catch (error) {
    return NextResponse.json(
      { error: 'Internal Server Error', message: (error as Error).message },
      { status: 500 }
    );
  }
}
