import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { DB_TYPE, pool, queryDB } from '@/lib/db';
import { ensureBillingSchema } from '@/lib/billing-schema';
import { PlanKey } from '@/lib/plan-policy';
import {
  computeNextExpiresAt,
  confirmTossPayment,
  formatTossPaymentMethod,
} from '@/lib/toss';

interface OrderRow {
  id: number | string;
  order_id: string;
  user_id: string | number;
  plan_key: PlanKey;
  duration_months: number;
  amount: number;
  order_name: string;
  status: string;
  payment_key: string | null;
  method: string | null;
  receipt_url: string | null;
  approved_at: string | Date | null;
}

export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);
  const sessionUserId = (session?.user as { id?: string } | undefined)?.id;
  if (!session?.user || !sessionUserId) {
    return NextResponse.json(
      { error: 'Unauthorized', message: '결제 승인을 처리하려면 로그인 상태여야 합니다.' },
      { status: 401 }
    );
  }

  const userId = String(sessionUserId);

  try {
    const body = await request.json();
    const paymentKey = typeof body?.paymentKey === 'string' ? body.paymentKey.trim() : '';
    const orderId = typeof body?.orderId === 'string' ? body.orderId.trim() : '';
    const amount = Number(body?.amount);

    if (!paymentKey || !orderId || !Number.isInteger(amount) || amount <= 0) {
      return NextResponse.json(
        { error: 'Bad Request', message: '유효하지 않은 결제 승인 파라미터입니다.' },
        { status: 400 }
      );
    }

    await ensureBillingSchema();

    const orders =
      DB_TYPE === 'postgres'
        ? (
            await pool.query<OrderRow>(
              `SELECT id, order_id, user_id, plan_key, duration_months, amount, order_name,
                      status, payment_key, method, receipt_url, approved_at
               FROM payment_orders
               WHERE order_id = $1
               LIMIT 1`,
              [orderId]
            )
          ).rows
        : await queryDB<OrderRow>(
            `SELECT id, order_id, user_id, plan_key, duration_months, amount, order_name,
                    status, payment_key, method, receipt_url, approved_at
             FROM payment_orders
             WHERE order_id = $1
             LIMIT 1`,
            [orderId]
          );

    const order = orders[0];
    if (!order || String(order.user_id) !== userId) {
      return NextResponse.json(
        { error: 'Not Found', message: '결제 주문 정보를 찾을 수 없습니다.' },
        { status: 404 }
      );
    }

    // 금액 위변조 검증: DB에 기록된 서버 계산 금액과 반드시 일치해야 함
    if (Number(order.amount) !== amount) {
      return NextResponse.json(
        {
          error: 'Amount Mismatch',
          message: '결제 금액이 주문 정보와 일치하지 않습니다.',
        },
        { status: 400 }
      );
    }

    // 멱등성 처리: 이미 동일 paymentKey로 완료된 주문이면 그대로 성공 응답
    if (order.status === 'DONE') {
      if (order.payment_key === paymentKey) {
        const subRows = await queryDB<{ expires_at?: string | Date | null }>(
          'SELECT expires_at FROM subscriptions WHERE user_id = $1 LIMIT 1',
          [userId]
        );
        return NextResponse.json({
          status: 'DONE',
          orderId: order.order_id,
          orderName: order.order_name,
          planKey: order.plan_key,
          durationMonths: Number(order.duration_months),
          amount: Number(order.amount),
          method: order.method || '카드/간편결제',
          receiptUrl: order.receipt_url || null,
          approvedAt: order.approved_at ? new Date(order.approved_at).toISOString() : null,
          expiresAt: subRows[0]?.expires_at
            ? new Date(subRows[0].expires_at).toISOString()
            : null,
        });
      }
      return NextResponse.json(
        { error: 'Conflict', message: '이미 완료된 주문입니다.' },
        { status: 409 }
      );
    }

    if (order.status !== 'READY') {
      return NextResponse.json(
        { error: 'Conflict', message: `승인할 수 없는 주문 상태(${order.status})입니다.` },
        { status: 409 }
      );
    }

    const tossRes = await confirmTossPayment({ paymentKey, orderId, amount });
    if (!tossRes.ok) {
      if (DB_TYPE === 'postgres') {
        await pool.query(
          `UPDATE payment_orders
           SET status = 'FAILED', fail_reason = $1, raw_response = $2::jsonb, updated_at = CURRENT_TIMESTAMP
           WHERE order_id = $3 AND status = 'READY'`,
          [tossRes.message, JSON.stringify(tossRes.raw || {}), orderId]
        );
      } else {
        await queryDB(
          `UPDATE payment_orders
           SET status = $1, fail_reason = $2, raw_response = $3, updated_at = CURRENT_TIMESTAMP
           WHERE order_id = $4 AND status = $5`,
          ['FAILED', tossRes.message, JSON.stringify(tossRes.raw || {}), orderId, 'READY']
        );
      }

      return NextResponse.json(
        {
          error: tossRes.code,
          message: tossRes.message,
        },
        { status: tossRes.status >= 400 && tossRes.status < 500 ? 400 : 502 }
      );
    }

    const tossData = tossRes.data;
    const methodLabel = formatTossPaymentMethod(tossData);
    const receiptUrl = tossData.receipt?.url || null;
    const approvedAt = tossData.approvedAt ? new Date(tossData.approvedAt) : new Date();
    const durationMonths: 1 | 12 = Number(order.duration_months) === 12 ? 12 : 1;

    let nextExpiresAt: Date;

    if (DB_TYPE === 'postgres') {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');

        const subRes = await client.query<{
          plan_tier: string;
          expires_at: string | Date | null;
        }>('SELECT plan_tier, expires_at FROM subscriptions WHERE user_id = $1 FOR UPDATE', [
          userId,
        ]);

        nextExpiresAt = computeNextExpiresAt({
          currentPlanTier: subRes.rows[0]?.plan_tier,
          currentExpiresAt: subRes.rows[0]?.expires_at,
          targetPlanKey: order.plan_key,
          durationMonths,
        });

        await client.query(
          `UPDATE payment_orders
           SET status = 'DONE',
               payment_key = $1,
               method = $2,
               receipt_url = $3,
               raw_response = $4::jsonb,
               approved_at = $5,
               updated_at = CURRENT_TIMESTAMP
           WHERE order_id = $6`,
          [paymentKey, methodLabel, receiptUrl, JSON.stringify(tossData), approvedAt, orderId]
        );

        await client.query(
          `INSERT INTO subscriptions (user_id, plan_tier, status, expires_at, updated_at)
           VALUES ($1, $2, 'active', $3, CURRENT_TIMESTAMP)
           ON CONFLICT (user_id) DO UPDATE SET
             plan_tier = EXCLUDED.plan_tier,
             status = 'active',
             expires_at = EXCLUDED.expires_at,
             updated_at = CURRENT_TIMESTAMP`,
          [userId, order.plan_key, nextExpiresAt]
        );

        await client.query('COMMIT');
      } catch (txErr) {
        await client.query('ROLLBACK');
        throw txErr;
      } finally {
        client.release();
      }
    } else {
      const subs = await queryDB<{ plan_tier: string; expires_at: string | null }>(
        'SELECT plan_tier, expires_at FROM subscriptions WHERE user_id = $1 LIMIT 1',
        [userId]
      );
      nextExpiresAt = computeNextExpiresAt({
        currentPlanTier: subs[0]?.plan_tier,
        currentExpiresAt: subs[0]?.expires_at,
        targetPlanKey: order.plan_key,
        durationMonths,
      });

      await queryDB(
        `UPDATE payment_orders
         SET status = $1, payment_key = $2, method = $3, receipt_url = $4,
             raw_response = $5, approved_at = $6, updated_at = CURRENT_TIMESTAMP
         WHERE order_id = $7`,
        [
          'DONE',
          paymentKey,
          methodLabel,
          receiptUrl,
          JSON.stringify(tossData),
          approvedAt.toISOString(),
          orderId,
        ]
      );

      if (subs[0]) {
        await queryDB(
          `UPDATE subscriptions
           SET plan_tier = $1, status = $2, expires_at = $3, updated_at = CURRENT_TIMESTAMP
           WHERE user_id = $4`,
          [order.plan_key, 'active', nextExpiresAt.toISOString(), userId]
        );
      } else {
        await queryDB(
          `INSERT INTO subscriptions (user_id, plan_tier, status, expires_at)
           VALUES ($1, $2, $3, $4)`,
          [userId, order.plan_key, 'active', nextExpiresAt.toISOString()]
        );
      }
      await queryDB('UPDATE users SET plan_tier = $1 WHERE id = $2', [order.plan_key, userId]);
    }

    return NextResponse.json({
      status: 'DONE',
      orderId,
      orderName: order.order_name,
      planKey: order.plan_key,
      durationMonths,
      amount: Number(order.amount),
      method: methodLabel,
      receiptUrl,
      approvedAt: approvedAt.toISOString(),
      expiresAt: nextExpiresAt.toISOString(),
    });
  } catch (error) {
    console.error('[Billing Confirm] Error:', error);
    return NextResponse.json(
      { error: 'Internal Server Error', message: '결제 승인 처리 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}
