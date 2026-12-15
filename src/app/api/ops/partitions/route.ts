import { NextRequest, NextResponse } from 'next/server';
import { DB_TYPE, pool } from '@/lib/db';
import { recordAdminAuditLog, requireOpsAdmin } from '@/lib/ops-auth';
import { syncHealthLogPartitions } from '@/lib/partitions';

export async function GET(request: NextRequest) {
  const admin = await requireOpsAdmin(request);
  if (!admin) {
    return NextResponse.json({ error: 'Not Found' }, { status: 404 });
  }

  try {
    if (DB_TYPE !== 'postgres') {
      return NextResponse.json({ partitions: [], mode: DB_TYPE });
    }

    const res = await pool.query<{
      table_name: string;
      bound: string;
      total_bytes: string;
      estimated_rows: string;
    }>(`
      SELECT
        c.relname AS table_name,
        pg_get_expr(c.relpartbound, c.oid) AS bound,
        pg_total_relation_size(c.oid)::text AS total_bytes,
        COALESCE(s.n_live_tup, 0)::text AS estimated_rows
      FROM pg_inherits i
      JOIN pg_class c ON c.oid = i.inhrelid
      JOIN pg_class p ON p.oid = i.inhparent
      LEFT JOIN pg_stat_user_tables s ON s.relid = c.oid
      WHERE p.relname = 'health_logs'
      ORDER BY c.relname ASC
    `);

    const partitions = res.rows.map((row) => ({
      table_name: row.table_name,
      bound: row.bound,
      total_bytes: Number(row.total_bytes),
      estimated_rows: Number(row.estimated_rows),
    }));

    return NextResponse.json({ partitions, mode: DB_TYPE });
  } catch (error) {
    return NextResponse.json(
      { error: 'Internal Server Error', message: (error as Error).message },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const admin = await requireOpsAdmin(request);
  if (!admin) {
    return NextResponse.json({ error: 'Not Found' }, { status: 404 });
  }

  try {
    if (DB_TYPE !== 'postgres') {
      return NextResponse.json({ status: 'skipped', reason: 'sqlite_mode' });
    }

    const result = await syncHealthLogPartitions(6, 3);

    await recordAdminAuditLog({
      adminUserId: admin.userId,
      adminEmail: admin.email,
      action: 'SYNC_PARTITIONS',
      targetType: 'partition',
      detail: result,
      ipAddress: admin.ipAddress,
    });

    return NextResponse.json({ status: 'ok', ...result });
  } catch (error) {
    return NextResponse.json(
      { error: 'Internal Server Error', message: (error as Error).message },
      { status: 500 }
    );
  }
}
