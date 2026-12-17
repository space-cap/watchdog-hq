import { NextRequest, NextResponse } from 'next/server';
import { DB_TYPE, pool, queryDB } from '@/lib/db';
import { requireOpsAdmin } from '@/lib/ops-auth';

export async function GET(request: NextRequest) {
  const admin = await requireOpsAdmin(request);
  if (!admin) {
    return NextResponse.json({ error: 'Not Found' }, { status: 404 });
  }

  const q = (request.nextUrl.searchParams.get('q') || '').trim().toLowerCase();
  const plan = (request.nextUrl.searchParams.get('plan') || '').trim();

  try {
    if (DB_TYPE === 'postgres') {
      const conditions: string[] = [];
      const params: any[] = [];

      if (q) {
        params.push(`%${q}%`);
        conditions.push(`(LOWER(u.email) LIKE $${params.length} OR LOWER(COALESCE(u.name, '')) LIKE $${params.length})`);
      }

      if (plan && plan !== 'ALL') {
        params.push(plan);
        conditions.push(`COALESCE(s.plan_tier, 'Free') = $${params.length}`);
      }

      const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

      const res = await pool.query(
        `SELECT
           u.id,
           u.email,
           u.name,
           u.role,
           COALESCE(u.auth_provider, CASE WHEN u.password_hash IS NOT NULL THEN 'credentials' ELSE 'oauth' END) AS auth_provider,
           u.created_at,
           COALESCE(s.plan_tier, 'Free') AS plan_tier,
           COALESCE(s.status, 'active') AS subscription_status,
           COUNT(t.id)::int AS target_count
         FROM users u
         LEFT JOIN subscriptions s ON s.user_id = u.id
         LEFT JOIN health_targets t ON t.user_id = u.id
         ${whereSql}
         GROUP BY u.id, u.email, u.name, u.role, u.auth_provider, u.password_hash, u.created_at, s.plan_tier, s.status
         ORDER BY u.created_at DESC
         LIMIT 200`,
        params
      );

      return NextResponse.json({ users: res.rows });
    }

    const users = await queryDB<any>(
      "SELECT id, email, name, role, COALESCE(auth_provider, 'credentials') AS auth_provider, plan_tier, created_at FROM users ORDER BY created_at DESC LIMIT 200"
    );
    return NextResponse.json({ users });
  } catch (error) {
    return NextResponse.json(
      { error: 'Internal Server Error', message: (error as Error).message },
      { status: 500 }
    );
  }
}
