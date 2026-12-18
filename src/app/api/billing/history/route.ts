import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { DB_TYPE, pool, queryDB } from '@/lib/db';
import { ensureBillingSchema } from '@/lib/billing-schema';

export async function GET() {
  const session = await getServerSession(authOptions);
  const sessionUserId = (session?.user as { id?: string } | undefined)?.id;
  if (!session?.user || !sessionUserId) {
    return NextResponse.json(
      { error: 'Unauthorized', message: '로그인이 필요합니다.' },
      { status: 401 }
    );
  }

  const userId = String(sessionUserId);

  try {
    await ensureBillingSchema();

    const rows =
      DB_TYPE === 'postgres'
        ? (
            await pool.query(
              `SELECT order_id, plan_key, duration_months, amount, order_name,
                      status, method, receipt_url, fail_reason, approved_at, created_at
               FROM payment_orders
               WHERE user_id = $1
               ORDER BY created_at DESC
               LIMIT 20`,
              [userId]
            )
          ).rows
        : await queryDB<Record<string, unknown>>(
            `SELECT order_id, plan_key, duration_months, amount, order_name,
                    status, method, receipt_url, fail_reason, approved_at, created_at
             FROM payment_orders
             WHERE user_id = $1
             ORDER BY created_at DESC
             LIMIT 20`,
            [userId]
          );

    return NextResponse.json({ orders: rows || [] });
  } catch (error) {
    console.error('[Billing History] Error:', error);
    return NextResponse.json(
      { error: 'Internal Server Error', message: '결제 내역 조회 실패' },
      { status: 500 }
    );
  }
}
