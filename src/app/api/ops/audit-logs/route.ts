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
      const res = await pool.query(
        `SELECT id, admin_email, action, target_type, target_id, detail, ip_address, created_at
         FROM admin_audit_logs
         ORDER BY created_at DESC
         LIMIT 50`
      );
      return NextResponse.json({ logs: res.rows });
    }

    const logs = await queryDB<any>(
      'SELECT id, admin_email, action, target_type, target_id, detail, ip_address, created_at FROM admin_audit_logs ORDER BY created_at DESC LIMIT 50'
    );
    return NextResponse.json({ logs });
  } catch (error) {
    return NextResponse.json(
      { error: 'Internal Server Error', message: (error as Error).message },
      { status: 500 }
    );
  }
}
